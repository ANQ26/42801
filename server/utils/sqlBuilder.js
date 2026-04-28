class SqlBuilder {
  constructor() {
    this._select = []
    this._from = ''
    this._joins = []
    this._where = []
    this._groupBy = []
    this._having = []
    this._orderBy = []
    this._limit = null
    this._offset = null
    this._values = []
    this._set = []
    this._table = ''
    this._queryType = null
    this._params = []
  }
  
  select(...fields) {
    this._queryType = 'SELECT'
    if (fields.length === 0) {
      this._select = ['*']
    } else {
      this._select = [...this._select, ...fields]
    }
    return this
  }
  
  selectRaw(raw, params = []) {
    this._queryType = 'SELECT'
    this._select.push(raw)
    this._params.push(...params)
    return this
  }
  
  count(field = '*', alias = 'count') {
    this._queryType = 'SELECT'
    this._select.push(`COUNT(${field}) AS ??`)
    this._params.push(alias)
    return this
  }
  
  sum(field, alias) {
    this._queryType = 'SELECT'
    const expr = alias ? `SUM(${field}) AS ??` : `SUM(${field})`
    this._select.push(expr)
    if (alias) this._params.push(alias)
    return this
  }
  
  avg(field, alias) {
    this._queryType = 'SELECT'
    const expr = alias ? `AVG(${field}) AS ??` : `AVG(${field})`
    this._select.push(expr)
    if (alias) this._params.push(alias)
    return this
  }
  
  from(table, alias = null) {
    if (alias) {
      this._from = `?? AS ??`
      this._params.push(table, alias)
    } else {
      this._from = '??'
      this._params.push(table)
    }
    return this
  }
  
  join(table, on, type = 'INNER') {
    this._joins.push(`${type} JOIN ?? ON ${on}`)
    this._params.push(table)
    return this
  }
  
  leftJoin(table, on) {
    return this.join(table, on, 'LEFT')
  }
  
  rightJoin(table, on) {
    return this.join(table, on, 'RIGHT')
  }
  
  innerJoin(table, on) {
    return this.join(table, on, 'INNER')
  }
  
  where(field, operator = '=', value = undefined) {
    if (value === undefined) {
      value = operator
      operator = '='
    }
    
    if (value === null) {
      if (operator === '=') {
        this._where.push(`?? IS NULL`)
      } else if (operator === '!=' || operator === '<>') {
        this._where.push(`?? IS NOT NULL`)
      }
      this._params.push(field)
    } else {
      this._where.push(`?? ${operator} ?`)
      this._params.push(field, value)
    }
    
    return this
  }
  
  whereRaw(raw, params = []) {
    this._where.push(raw)
    this._params.push(...params)
    return this
  }
  
  whereIn(field, values) {
    if (!Array.isArray(values) || values.length === 0) {
      this._where.push('1=0')
      return this
    }
    
    const placeholders = values.map(() => '?').join(', ')
    this._where.push(`?? IN (${placeholders})`)
    this._params.push(field, ...values)
    return this
  }
  
  whereNotIn(field, values) {
    if (!Array.isArray(values) || values.length === 0) {
      return this
    }
    
    const placeholders = values.map(() => '?').join(', ')
    this._where.push(`?? NOT IN (${placeholders})`)
    this._params.push(field, ...values)
    return this
  }
  
  whereBetween(field, min, max) {
    this._where.push('?? BETWEEN ? AND ?')
    this._params.push(field, min, max)
    return this
  }
  
  whereLike(field, value) {
    this._where.push('?? LIKE ?')
    this._params.push(field, `%${value}%`)
    return this
  }
  
  orWhere(field, operator = '=', value = undefined) {
    if (this._where.length === 0) {
      return this.where(field, operator, value)
    }
    
    if (value === undefined) {
      value = operator
      operator = '='
    }
    
    const lastCondition = this._where.pop()
    this._where.push(`(${lastCondition} OR ?? ${operator} ?)`)
    this._params.push(field, value)
    
    return this
  }
  
  andWhere(field, operator = '=', value = undefined) {
    return this.where(field, operator, value)
  }
  
  groupBy(...fields) {
    this._groupBy = [...this._groupBy, ...fields]
    return this
  }
  
  having(condition, ...params) {
    this._having.push(condition)
    this._params.push(...params)
    return this
  }
  
  orderBy(field, direction = 'ASC') {
    const validDirections = ['ASC', 'DESC', 'asc', 'desc']
    const dir = validDirections.includes(direction) ? direction.toUpperCase() : 'ASC'
    this._orderBy.push(`?? ${dir}`)
    this._params.push(field)
    return this
  }
  
  orderByRaw(raw, params = []) {
    this._orderBy.push(raw)
    this._params.push(...params)
    return this
  }
  
  limit(limit, offset = null) {
    this._limit = limit
    if (offset !== null) {
      this._offset = offset
    }
    return this
  }
  
  offset(offset) {
    this._offset = offset
    return this
  }
  
  forPage(page, perPage) {
    return this.limit(perPage, (page - 1) * perPage)
  }
  
  insert(table) {
    this._queryType = 'INSERT'
    this._table = table
    return this
  }
  
  values(data) {
    if (Array.isArray(data)) {
      if (data.length === 0) return this
      
      const fields = Object.keys(data[0])
      const allValues = []
      
      for (const row of data) {
        const rowValues = fields.map(field => row[field])
        allValues.push(...rowValues)
      }
      
      const fieldPlaceholders = fields.map(() => '??').join(', ')
      const rowPlaceholders = `(${fields.map(() => '?').join(', ')})`
      const allRowPlaceholders = data.map(() => rowPlaceholders).join(', ')
      
      this._select = fields
      this._values = [`INSERT INTO ?? (${fieldPlaceholders}) VALUES ${allRowPlaceholders}`]
      this._params = [this._table, ...fields, ...allValues]
      
    } else {
      const fields = Object.keys(data)
      const values = Object.values(data)
      
      const fieldPlaceholders = fields.map(() => '??').join(', ')
      const valuePlaceholders = values.map(() => '?').join(', ')
      
      this._select = fields
      this._values = [`INSERT INTO ?? (${fieldPlaceholders}) VALUES (${valuePlaceholders})`]
      this._params = [this._table, ...fields, ...values]
    }
    
    return this
  }
  
  update(table) {
    this._queryType = 'UPDATE'
    this._table = table
    return this
  }
  
  set(data) {
    const fields = Object.keys(data)
    const values = Object.values(data)
    
    this._set = fields.map(field => '?? = ?')
    this._params = [...fields.flatMap((f, i) => [f, values[i]])]
    
    return this
  }
  
  setRaw(raw, params = []) {
    this._set.push(raw)
    this._params.push(...params)
    return this
  }
  
  delete(table = null) {
    this._queryType = 'DELETE'
    if (table) {
      this._table = table
    }
    return this
  }
  
  build() {
    let sql = ''
    const params = [...this._params]
    
    switch (this._queryType) {
      case 'SELECT':
        sql = `SELECT ${this._select.length > 0 ? this._select.join(', ') : '*'}`
        if (this._from) {
          sql += ` FROM ${this._from}`
        }
        if (this._joins.length > 0) {
          sql += ` ${this._joins.join(' ')}`
        }
        if (this._where.length > 0) {
          sql += ` WHERE ${this._where.join(' AND ')}`
        }
        if (this._groupBy.length > 0) {
          sql += ` GROUP BY ${this._groupBy.join(', ')}`
        }
        if (this._having.length > 0) {
          sql += ` HAVING ${this._having.join(' AND ')}`
        }
        if (this._orderBy.length > 0) {
          sql += ` ORDER BY ${this._orderBy.join(', ')}`
        }
        if (this._limit !== null) {
          sql += ' LIMIT ?'
          params.push(this._limit)
        }
        if (this._offset !== null) {
          sql += ' OFFSET ?'
          params.push(this._offset)
        }
        break
        
      case 'INSERT':
        return {
          sql: this._values[0],
          params,
          queryType: 'INSERT'
        }
        
      case 'UPDATE':
        sql = `UPDATE ??`
        params.unshift(this._table)
        
        if (this._set.length > 0) {
          sql += ` SET ${this._set.join(', ')}`
        }
        
        if (this._where.length > 0) {
          sql += ` WHERE ${this._where.join(' AND ')}`
        }
        break
        
      case 'DELETE':
        sql = 'DELETE'
        
        if (this._from) {
          sql += ` FROM ${this._from}`
        } else if (this._table) {
          sql += ' FROM ??'
          params.unshift(this._table)
        }
        
        if (this._where.length > 0) {
          sql += ` WHERE ${this._where.join(' AND ')}`
        }
        break
    }
    
    return {
      sql,
      params,
      queryType: this._queryType
    }
  }
  
  clone() {
    const cloned = new SqlBuilder()
    cloned._select = [...this._select]
    cloned._from = this._from
    cloned._joins = [...this._joins]
    cloned._where = [...this._where]
    cloned._groupBy = [...this._groupBy]
    cloned._having = [...this._having]
    cloned._orderBy = [...this._orderBy]
    cloned._limit = this._limit
    cloned._offset = this._offset
    cloned._values = [...this._values]
    cloned._set = [...this._set]
    cloned._table = this._table
    cloned._queryType = this._queryType
    cloned._params = [...this._params]
    return cloned
  }
  
  toString() {
    const { sql, params } = this.build()
    let result = sql
    for (let i = params.length - 1; i >= 0; i--) {
      const param = params[i]
      const replacement = typeof param === 'string' ? `'${param.replace(/'/g, "\\'")}'` : param
      if (sql.includes('??')) {
        let count = 0
        result = result.replace(/\?\?|\?/g, match => {
          if (match === '??') {
            return count++ < i ? match : `\`${replacement}\``
          }
          return match
        })
      } else {
        result = result.replace(/\?/g, () => replacement)
      }
    }
    return result
  }
}

const OPERATORS = {
  EQ: '=',
  NE: '!=',
  GT: '>',
  GTE: '>=',
  LT: '<',
  LTE: '<=',
  LIKE: 'LIKE',
  NOT_LIKE: 'NOT LIKE',
  IN: 'IN',
  NOT_IN: 'NOT IN',
  BETWEEN: 'BETWEEN',
  IS_NULL: 'IS NULL',
  IS_NOT_NULL: 'IS NOT NULL'
}

function sql() {
  return new SqlBuilder()
}

function select(...fields) {
  return sql().select(...fields)
}

function insert(table) {
  return sql().insert(table)
}

function update(table) {
  return sql().update(table)
}

function del(table) {
  return sql().delete(table)
}

module.exports = {
  SqlBuilder,
  sql,
  select,
  insert,
  update,
  delete: del,
  OPERATORS
}
