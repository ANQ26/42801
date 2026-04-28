const { pool } = require('../config/database')
const { createLogger } = require('./logger')

const logger = createLogger('transaction', 'db')

class TransactionManager {
  constructor(connectionPool = pool) {
    this.pool = connectionPool
  }
  
  async executeTransaction(operations, options = {}) {
    const { 
      isolationLevel = 'READ COMMITTED',
      timeout = 30000,
      onSuccess = null,
      onError = null,
      maxRetries = 3,
      retryDelay = 100
    } = options
    
    let connection = null
    let lastError = null
    let attempts = 0
    
    while (attempts < maxRetries) {
      attempts++
      
      try {
        connection = await this.pool.getConnection()
        
        await this.beginTransaction(connection, isolationLevel)
        
        const result = await operations(connection)
        
        await this.commit(connection)
        
        if (onSuccess) {
          await onSuccess(result, connection)
        }
        
        logger.info('事务执行成功', {
          attempts,
          isolationLevel,
          resultType: typeof result
        })
        
        return result
        
      } catch (error) {
        lastError = error
        
        if (connection) {
          try {
            await this.rollback(connection)
            logger.warn('事务已回滚', { error: error.message })
          } catch (rollbackError) {
            logger.error('回滚失败', { error: rollbackError.message })
          }
        }
        
        if (this.shouldRetry(error, attempts, maxRetries)) {
          logger.warn(`事务重试中 (${attempts}/${maxRetries})`, { error: error.message })
          await this.delay(retryDelay * attempts)
          continue
        }
        
        if (onError) {
          await onError(error, connection)
        }
        
        logger.error('事务执行失败', { 
          error: error.message,
          attempts,
          stack: error.stack
        })
        
        throw error
        
      } finally {
        if (connection) {
          try {
            connection.release()
          } catch (releaseError) {
            logger.error('连接释放失败', { error: releaseError.message })
          }
        }
      }
    }
    
    throw lastError
  }
  
  async beginTransaction(connection, isolationLevel) {
    if (isolationLevel) {
      await connection.query(`SET TRANSACTION ISOLATION LEVEL ${isolationLevel}`)
    }
    await connection.query('START TRANSACTION')
    logger.debug('事务已开始', { isolationLevel })
  }
  
  async commit(connection) {
    await connection.query('COMMIT')
    logger.debug('事务已提交')
  }
  
  async rollback(connection) {
    await connection.query('ROLLBACK')
    logger.debug('事务已回滚')
  }
  
  shouldRetry(error, attempts, maxRetries) {
    if (attempts >= maxRetries) return false
    
    const retryableErrors = [
      'ER_LOCK_DEADLOCK',
      'ER_LOCK_WAIT_TIMEOUT',
      'ER_TOO_MANY_CONNECTIONS',
      'ECONNRESET',
      'ETIMEDOUT'
    ]
    
    return retryableErrors.includes(error.code)
  }
  
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
  
  async executeWithRetry(queryFn, options = {}) {
    const { 
      maxRetries = 3, 
      retryDelay = 100,
      onRetry = null
    } = options
    
    let lastError = null
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        return await queryFn()
      } catch (error) {
        lastError = error
        
        if (this.shouldRetry(error, attempt + 1, maxRetries)) {
          if (onRetry) {
            onRetry(error, attempt + 1, maxRetries)
          }
          await this.delay(retryDelay * (attempt + 1))
          continue
        }
        
        throw error
      }
    }
    
    throw lastError
  }
  
  static getInstance(connectionPool = pool) {
    if (!TransactionManager.instance) {
      TransactionManager.instance = new TransactionManager(connectionPool)
    }
    return TransactionManager.instance
  }
}

const transactionManager = TransactionManager.getInstance()

async function transaction(operations, options = {}) {
  return transactionManager.executeTransaction(operations, options)
}

const ISOLATION_LEVELS = {
  READ_UNCOMMITTED: 'READ UNCOMMITTED',
  READ_COMMITTED: 'READ COMMITTED',
  REPEATABLE_READ: 'REPEATABLE READ',
  SERIALIZABLE: 'SERIALIZABLE'
}

module.exports = {
  TransactionManager,
  transactionManager,
  transaction,
  ISOLATION_LEVELS
}
