import { getTableColumns, getTableName, type Table } from 'drizzle-orm';
import type * as schema from './schema.ts';

type Row = Record<string, any>;

interface TableStore {
  rows: Row[];
  nextId: number;
  keyByColName: Map<string, string>;
  colNameByKey: Map<string, string>;
}

const DEFAULT_VALUES_BY_TABLE: Record<string, () => Partial<Row>> = {
  users: () => ({ createdAt: new Date() }),
  careers: () => ({ averageTimelineWeeks: 12 }),
  student_profiles: () => ({
    weeklyHours: 8,
    targetTimelineWeeks: 12,
    selectedCareerId: null,
    onboardingCompleted: false,
    updatedAt: new Date(),
  }),
  assessments: () => ({ createdAt: new Date() }),
  skill_assessments: () => ({ createdAt: new Date() }),
  career_analyses: () => ({ careerId: null, createdAt: new Date() }),
  roadmaps: () => ({ careerId: null, createdAt: new Date() }),
  roadmap_tasks: () => ({ isCompleted: false, completedAt: null }),
  student_projects: () => ({
    status: 'active',
    completionPercentage: 0,
    startedAt: new Date(),
    completedAt: null,
  }),
  project_tasks: () => ({ isCompleted: false, completedAt: null }),
  portfolio_projects: () => ({
    studentProjectId: null,
    githubUrl: '',
    liveDemoUrl: '',
    createdAt: new Date(),
  }),
};

function isColumn(obj: unknown): obj is { name: string; table: Table } {
  return Boolean(
    obj &&
      typeof obj === 'object' &&
      'name' in obj &&
      'table' in obj &&
      typeof (obj as any).name === 'string'
  );
}

function isSql(obj: unknown): obj is { queryChunks: unknown[] } {
  return Boolean(
    obj &&
      typeof obj === 'object' &&
      'queryChunks' in obj &&
      Array.isArray((obj as any).queryChunks)
  );
}

function isStringChunk(chunk: unknown): boolean {
  return Boolean(
    chunk && typeof chunk === 'object' && 'value' in chunk && Array.isArray((chunk as any).value)
  );
}

function getChunkStrings(chunk: unknown): string {
  if (isStringChunk(chunk)) {
    return (chunk as any).value.join('');
  }
  return '';
}

function extractValue(chunk: unknown): unknown {
  if (chunk && typeof chunk === 'object' && 'value' in chunk && !Array.isArray((chunk as any).value)) {
    return (chunk as any).value;
  }
  return chunk;
}

export function createMockDb(_schema: typeof schema) {
  const stores = new Map<string, TableStore>();

  function getStore(table: Table): TableStore {
    const tableName = getTableName(table);
    let store = stores.get(tableName);
    if (!store) {
      const cols = getTableColumns(table);
      const keyByColName = new Map<string, string>();
      const colNameByKey = new Map<string, string>();
      for (const [propKey, col] of Object.entries(cols)) {
        keyByColName.set(col.name, propKey);
        colNameByKey.set(propKey, col.name);
      }
      store = {
        rows: [],
        nextId: 1,
        keyByColName,
        colNameByKey,
      };
      stores.set(tableName, store);
    }
    return store;
  }

  function readCol(rowByTable: Map<string, Row>, col: { name: string; table: Table }): unknown {
    const tName = getTableName(col.table);
    const row = rowByTable.get(tName);
    if (!row) return undefined;
    const store = getStore(col.table);
    const propKey = store.keyByColName.get(col.name) ?? col.name;
    return row[propKey];
  }

  function evaluateWhere(expr: unknown, rowByTable: Map<string, Row>): boolean {
    if (!expr) return true;
    if (!isSql(expr)) return true;

    const chunks = expr.queryChunks;
    const textJoined = chunks.map(getChunkStrings).join('');

    // Parenthesized or compound AND expression
    if (textJoined.includes(' and ') || (chunks.length === 3 && isSql(chunks[1]))) {
      const sqlChildren = chunks.filter(isSql);
      if (sqlChildren.length > 0) {
        return sqlChildren.every((child) => evaluateWhere(child, rowByTable));
      }
    }

    // LOWER(col) = LOWER(val)
    if (textJoined.includes('LOWER(') && textJoined.includes('= LOWER(')) {
      const col = chunks.find(isColumn);
      const valChunk = chunks.find(
        (c) => !isColumn(c) && !isSql(c) && !isStringChunk(c)
      );
      if (col) {
        const left = String(readCol(rowByTable, col) ?? '').toLowerCase();
        const right = String(extractValue(valChunk) ?? '').toLowerCase();
        return left === right;
      }
    }

    // Equality: col = valOrCol
    if (textJoined.includes('=')) {
      const cols = chunks.filter(isColumn);
      if (cols.length === 2) {
        return readCol(rowByTable, cols[0]) === readCol(rowByTable, cols[1]);
      }
      if (cols.length === 1) {
        const valChunk = chunks.find(
          (c) => !isColumn(c) && !isSql(c) && !isStringChunk(c)
        );
        return readCol(rowByTable, cols[0]) === extractValue(valChunk);
      }
    }

    return true;
  }

  function applyOrdering(
    rows: Map<string, Row>[],
    orderExprs: unknown[]
  ): Map<string, Row>[] {
    if (orderExprs.length === 0) return rows;
    return [...rows].sort((a, b) => {
      for (const expr of orderExprs) {
        let col: { name: string; table: Table } | undefined;
        let isDesc = false;
        if (isSql(expr)) {
          col = expr.queryChunks.find(isColumn);
          const str = expr.queryChunks.map(getChunkStrings).join('').toLowerCase();
          isDesc = str.includes('desc');
        } else if (isColumn(expr)) {
          col = expr;
        }
        if (!col) continue;
        const va = readCol(a, col);
        const vb = readCol(b, col);
        let cmp = 0;
        if (va instanceof Date && vb instanceof Date) {
          cmp = va.getTime() - vb.getTime();
        } else if (typeof va === 'number' && typeof vb === 'number') {
          cmp = va - vb;
        } else {
          cmp = String(va ?? '').localeCompare(String(vb ?? ''));
        }
        if (cmp !== 0) return isDesc ? -cmp : cmp;
      }
      return 0;
    });
  }

  function select(selection?: Record<string, unknown>) {
    let mainTable: Table | null = null;
    const joins: Array<{ table: Table; onExpr: unknown }> = [];
    let whereExpr: unknown = null;
    let orderExprs: unknown[] = [];
    let limitCount: number | null = null;

    const execute = async (): Promise<Row[]> => {
      if (!mainTable) return [];
      const mainStore = getStore(mainTable);
      const mainName = getTableName(mainTable);

      let joinedRows: Map<string, Row>[] = mainStore.rows.map((r) => {
        const m = new Map<string, Row>();
        m.set(mainName, r);
        return m;
      });

      for (const join of joins) {
        const joinStore = getStore(join.table);
        const joinName = getTableName(join.table);
        const nextJoined: Map<string, Row>[] = [];
        for (const baseMap of joinedRows) {
          for (const jr of joinStore.rows) {
            const candidate = new Map(baseMap);
            candidate.set(joinName, jr);
            if (evaluateWhere(join.onExpr, candidate)) {
              nextJoined.push(candidate);
            }
          }
        }
        joinedRows = nextJoined;
      }

      if (whereExpr) {
        joinedRows = joinedRows.filter((rowMap) => evaluateWhere(whereExpr, rowMap));
      }

      // Check for count(*) aggregation
      if (selection) {
        const entries = Object.entries(selection);
        const hasCount = entries.some(([, v]) => {
          if (!isSql(v)) return false;
          return v.queryChunks.map(getChunkStrings).join('').toLowerCase().includes('count(');
        });
        if (hasCount) {
          const out: Row = {};
          for (const [k, v] of entries) {
            if (isSql(v) && v.queryChunks.map(getChunkStrings).join('').toLowerCase().includes('count(')) {
              out[k] = joinedRows.length;
            }
          }
          return [out];
        }
      }

      if (orderExprs.length > 0) {
        joinedRows = applyOrdering(joinedRows, orderExprs);
      }

      if (limitCount !== null) {
        joinedRows = joinedRows.slice(0, limitCount);
      }

      if (!selection) {
        return joinedRows.map((m) => ({ ...m.get(mainName)! }));
      }

      return joinedRows.map((m) => {
        const out: Row = {};
        for (const [alias, target] of Object.entries(selection)) {
          if (isColumn(target)) {
            out[alias] = readCol(m, target);
          } else if (target && typeof target === 'object') {
            try {
              const tName = getTableName(target as Table);
              out[alias] = m.get(tName) ? { ...m.get(tName)! } : null;
            } catch {
              out[alias] = null;
            }
          }
        }
        return out;
      });
    };

    const builder: any = {
      from(table: Table) {
        mainTable = table;
        return builder;
      },
      innerJoin(table: Table, onExpr: unknown) {
        joins.push({ table, onExpr });
        return builder;
      },
      where(expr: unknown) {
        whereExpr = expr;
        return builder;
      },
      orderBy(...exprs: unknown[]) {
        orderExprs = exprs;
        return builder;
      },
      limit(n: number) {
        limitCount = n;
        return builder;
      },
      then(onFulfilled?: (v: Row[]) => any, onRejected?: (e: any) => any) {
        return execute().then(onFulfilled, onRejected);
      },
    };

    return builder;
  }

  function insert(table: Table) {
    const store = getStore(table);
    const tableName = getTableName(table);
    let rowsToInsert: Row[] = [];
    let conflictTarget: { name: string; table: Table } | null = null;
    let conflictAction: 'nothing' | 'update' | null = null;
    let conflictSet: Row | null = null;
    let returningSelection: Record<string, unknown> | boolean = false;

    const execute = async (): Promise<Row[]> => {
      const results: Row[] = [];
      const defaultsFn = DEFAULT_VALUES_BY_TABLE[tableName];

      for (const item of rowsToInsert) {
        let existingRow: Row | undefined;
        if (conflictTarget) {
          const propKey = store.keyByColName.get(conflictTarget.name) ?? conflictTarget.name;
          existingRow = store.rows.find((r) => r[propKey] === item[propKey]);
        }

        if (existingRow) {
          if (conflictAction === 'nothing') {
            continue;
          }
          if (conflictAction === 'update' && conflictSet) {
            Object.assign(existingRow, conflictSet);
            results.push({ ...existingRow });
            continue;
          }
        }

        const newRow: Row = {
          ...(defaultsFn ? defaultsFn() : {}),
          ...item,
          id: item.id ?? store.nextId++,
        };
        store.rows.push(newRow);
        results.push({ ...newRow });
      }

      if (!returningSelection) return results;
      if (returningSelection === true) return results;
      return results.map((r) => {
        const out: Row = {};
        for (const [alias, col] of Object.entries(returningSelection as Record<string, unknown>)) {
          if (isColumn(col)) {
            const propKey = store.keyByColName.get(col.name) ?? col.name;
            out[alias] = r[propKey];
          }
        }
        return out;
      });
    };

    const builder: any = {
      values(vals: Row | Row[]) {
        rowsToInsert = Array.isArray(vals) ? vals : [vals];
        return builder;
      },
      onConflictDoNothing(opts?: { target?: { name: string; table: Table } }) {
        conflictAction = 'nothing';
        conflictTarget = opts?.target ?? null;
        return builder;
      },
      onConflictDoUpdate(opts: { target: { name: string; table: Table }; set: Row }) {
        conflictAction = 'update';
        conflictTarget = opts.target;
        conflictSet = opts.set;
        return builder;
      },
      returning(sel?: Record<string, unknown>) {
        returningSelection = sel ?? true;
        return builder;
      },
      then(onFulfilled?: (v: Row[]) => any, onRejected?: (e: any) => any) {
        return execute().then(onFulfilled, onRejected);
      },
    };

    return builder;
  }

  function update(table: Table) {
    const store = getStore(table);
    const tableName = getTableName(table);
    let setValues: Row = {};
    let whereExpr: unknown = null;
    let returningSelection: Record<string, unknown> | boolean = false;

    const execute = async (): Promise<Row[]> => {
      const updated: Row[] = [];
      for (const row of store.rows) {
        const map = new Map<string, Row>([[tableName, row]]);
        if (evaluateWhere(whereExpr, map)) {
          Object.assign(row, setValues);
          updated.push({ ...row });
        }
      }

      if (!returningSelection || returningSelection === true) return updated;
      return updated.map((r) => {
        const out: Row = {};
        for (const [alias, col] of Object.entries(returningSelection as Record<string, unknown>)) {
          if (isColumn(col)) {
            const propKey = store.keyByColName.get(col.name) ?? col.name;
            out[alias] = r[propKey];
          }
        }
        return out;
      });
    };

    const builder: any = {
      set(vals: Row) {
        setValues = vals;
        return builder;
      },
      where(expr: unknown) {
        whereExpr = expr;
        return builder;
      },
      returning(sel?: Record<string, unknown>) {
        returningSelection = sel ?? true;
        return builder;
      },
      then(onFulfilled?: (v: Row[]) => any, onRejected?: (e: any) => any) {
        return execute().then(onFulfilled, onRejected);
      },
    };

    return builder;
  }

  function del(table: Table) {
    const store = getStore(table);
    const tableName = getTableName(table);
    let whereExpr: unknown = null;
    let returningSelection: Record<string, unknown> | boolean = false;

    const execute = async (): Promise<Row[]> => {
      const deleted: Row[] = [];
      const kept: Row[] = [];
      for (const row of store.rows) {
        const map = new Map<string, Row>([[tableName, row]]);
        if (evaluateWhere(whereExpr, map)) {
          deleted.push({ ...row });
        } else {
          kept.push(row);
        }
      }
      store.rows = kept;

      if (!returningSelection || returningSelection === true) return deleted;
      return deleted.map((r) => {
        const out: Row = {};
        for (const [alias, col] of Object.entries(returningSelection as Record<string, unknown>)) {
          if (isColumn(col)) {
            const propKey = store.keyByColName.get(col.name) ?? col.name;
            out[alias] = r[propKey];
          }
        }
        return out;
      });
    };

    const builder: any = {
      where(expr: unknown) {
        whereExpr = expr;
        return builder;
      },
      returning(sel?: Record<string, unknown>) {
        returningSelection = sel ?? true;
        return builder;
      },
      then(onFulfilled?: (v: Row[]) => any, onRejected?: (e: any) => any) {
        return execute().then(onFulfilled, onRejected);
      },
    };

    return builder;
  }

  return {
    select,
    insert,
    update,
    delete: del,
  };
}
