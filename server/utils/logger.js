const fs = require('fs')
const path = require('path')
const { generateRequestId } = require('./security')

const LOG_LEVELS = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
  FATAL: 4
}

const LOG_LEVEL_NAMES = Object.keys(LOG_LEVELS)

const LOG_DIR = process.env.LOG_DIR || path.join(__dirname, '../logs')
const CURRENT_LOG_LEVEL = LOG_LEVELS[process.env.LOG_LEVEL?.toUpperCase()] || LOG_LEVELS.INFO
const LOG_TO_CONSOLE = process.env.LOG_TO_CONSOLE !== 'false'
const LOG_TO_FILE = process.env.LOG_TO_FILE !== 'false'
const MAX_LOG_FILE_SIZE = parseInt(process.env.MAX_LOG_FILE_SIZE) || 10 * 1024 * 1024
const MAX_LOG_FILES = parseInt(process.env.MAX_LOG_FILES) || 10

function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true })
  }
}

function getLogFileName(type = 'app') {
  const date = new Date().toISOString().slice(0, 10)
  return path.join(LOG_DIR, `${type}-${date}.log`)
}

function formatLogEntry(level, message, meta = {}, requestId = null) {
  const timestamp = new Date().toISOString()
  const levelName = LOG_LEVEL_NAMES[level] || 'UNKNOWN'
  
  const entry = {
    timestamp,
    level: levelName,
    message,
    requestId: requestId || generateRequestId(),
    ...meta
  }
  
  return entry
}

function formatForConsole(entry) {
  const colors = {
    DEBUG: '\x1b[36m',
    INFO: '\x1b[32m',
    WARN: '\x1b[33m',
    ERROR: '\x1b[31m',
    FATAL: '\x1b[35m',
    RESET: '\x1b[0m'
  }
  
  const levelColor = colors[entry.level] || colors.DEBUG
  const timestamp = entry.timestamp
  const level = entry.level.padEnd(5)
  const message = entry.message
  const meta = Object.keys(entry).filter(k => 
    !['timestamp', 'level', 'message', 'requestId'].includes(k)
  ).length > 0 ? JSON.stringify(entry, null, 2) : ''
  
  return `${timestamp} ${levelColor}[${level}]${colors.RESET} ${message} ${meta ? `\n${meta}` : ''}`
}

function formatForFile(entry) {
  return JSON.stringify(entry)
}

function shouldLog(level) {
  return level >= CURRENT_LOG_LEVEL
}

function rotateLogFile(filePath) {
  if (!fs.existsSync(filePath)) return
  
  const stats = fs.statSync(filePath)
  if (stats.size < MAX_LOG_FILE_SIZE) return
  
  const baseName = path.basename(filePath, '.log')
  const dirName = path.dirname(filePath)
  
  for (let i = MAX_LOG_FILES - 1; i >= 0; i--) {
    const oldPath = i === 0 ? filePath : path.join(dirName, `${baseName}.${i}.log`)
    const newPath = path.join(dirName, `${baseName}.${i + 1}.log`)
    
    if (fs.existsSync(oldPath)) {
      if (i + 1 >= MAX_LOG_FILES) {
        fs.unlinkSync(oldPath)
      } else {
        fs.renameSync(oldPath, newPath)
      }
    }
  }
}

function writeToFile(entry, type = 'app') {
  if (!LOG_TO_FILE) return
  
  ensureLogDir()
  
  const filePath = getLogFileName(type)
  rotateLogFile(filePath)
  
  const logLine = formatForFile(entry) + '\n'
  fs.appendFileSync(filePath, logLine, 'utf8')
}

function writeToConsole(entry) {
  if (!LOG_TO_CONSOLE) return
  console.log(formatForConsole(entry))
}

function log(level, message, meta = {}, requestId = null) {
  if (!shouldLog(level)) return
  
  const entry = formatLogEntry(level, message, meta, requestId)
  
  writeToConsole(entry)
  
  const logType = level >= LOG_LEVELS.ERROR ? 'error' : 'app'
  writeToFile(entry, logType)
  
  return entry
}

function debug(message, meta = {}, requestId = null) {
  return log(LOG_LEVELS.DEBUG, message, meta, requestId)
}

function info(message, meta = {}, requestId = null) {
  return log(LOG_LEVELS.INFO, message, meta, requestId)
}

function warn(message, meta = {}, requestId = null) {
  return log(LOG_LEVELS.WARN, message, meta, requestId)
}

function error(message, meta = {}, requestId = null) {
  return log(LOG_LEVELS.ERROR, message, meta, requestId)
}

function fatal(message, meta = {}, requestId = null) {
  return log(LOG_LEVELS.FATAL, message, meta, requestId)
}

function createOperationLogger(options = {}) {
  const { moduleName = 'unknown', actionPrefix = '' } = options
  
  return {
    logOperation(userId, action, details = {}, requestId = null) {
      const meta = {
        userId,
        module: moduleName,
        action: actionPrefix ? `${actionPrefix}:${action}` : action,
        ip: details.ip,
        userAgent: details.userAgent,
        resourceType: details.resourceType,
        resourceId: details.resourceId,
        oldValue: details.oldValue,
        newValue: details.newValue,
        result: details.result,
        error: details.error
      }
      
      const level = details.error ? LOG_LEVELS.WARN : LOG_LEVELS.INFO
      const message = details.error 
        ? `操作失败: ${action} - ${details.error}`
        : `操作成功: ${action}`
      
      return log(level, message, meta, requestId)
    },
    
    logAccess(userId, resourceType, resourceId, action = 'access', details = {}) {
      return this.logOperation(userId, action, {
        resourceType,
        resourceId,
        ...details
      })
    },
    
    logCreate(userId, resourceType, resourceId, newValue, details = {}) {
      return this.logOperation(userId, 'create', {
        resourceType,
        resourceId,
        newValue,
        result: 'success',
        ...details
      })
    },
    
    logUpdate(userId, resourceType, resourceId, oldValue, newValue, details = {}) {
      return this.logOperation(userId, 'update', {
        resourceType,
        resourceId,
        oldValue,
        newValue,
        result: 'success',
        ...details
      })
    },
    
    logDelete(userId, resourceType, resourceId, oldValue, details = {}) {
      return this.logOperation(userId, 'delete', {
        resourceType,
        resourceId,
        oldValue,
        result: 'success',
        ...details
      })
    },
    
    logError(userId, action, error, details = {}) {
      return this.logOperation(userId, action, {
        ...details,
        error: error.message || error,
        result: 'error'
      })
    }
  }
}

const createLogger = (moduleName, actionPrefix = '') => {
  return createOperationLogger({ moduleName, actionPrefix })
}

module.exports = {
  LOG_LEVELS,
  LOG_LEVEL_NAMES,
  debug,
  info,
  warn,
  error,
  fatal,
  log,
  createOperationLogger,
  createLogger,
  generateRequestId
}
