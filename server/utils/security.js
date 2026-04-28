const crypto = require('crypto')

const SENSITIVE_FIELDS = ['password', 'token', 'secret', 'credit_card', 'ssn', 'token', 'access_token', 'refresh_token']

const SALT_ROUNDS = 10
const JWT_SECRET = process.env.JWT_SECRET || 'default-secret-key-change-in-production'

function maskEmail(email) {
  if (!email || typeof email !== 'string') return email
  
  const [local, domain] = email.split('@')
  if (!domain) return maskMiddle(email, 1, 1)
  
  const maskedLocal = maskMiddle(local, 1, Math.max(1, Math.floor(local.length / 3)))
  return `${maskedLocal}@${domain}`
}

function maskPhone(phone) {
  if (!phone || typeof phone !== 'string') return phone
  
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.length < 7) return maskMiddle(cleaned, 0, 0)
  
  if (cleaned.length === 11) {
    return `${cleaned.slice(0, 3)}****${cleaned.slice(-4)}`
  }
  
  return maskMiddle(cleaned, cleaned.length > 4 ? 2 : 0, cleaned.length > 4 ? 2 : 0)
}

function maskMiddle(str, prefixLen = 2, suffixLen = 2, maskChar = '*') {
  if (!str || typeof str !== 'string') return str
  
  const strLen = str.length
  if (strLen <= prefixLen + suffixLen) {
    return maskChar.repeat(Math.max(1, strLen))
  }
  
  const prefix = str.slice(0, prefixLen)
  const suffix = str.slice(strLen - suffixLen)
  const masked = maskChar.repeat(strLen - prefixLen - suffixLen)
  
  return `${prefix}${masked}${suffix}`
}

function maskIdCard(idCard) {
  if (!idCard || typeof idCard !== 'string') return idCard
  
  const cleaned = idCard.trim()
  if (cleaned.length === 15) {
    return `${cleaned.slice(0, 6)}********${cleaned.slice(-2)}`
  }
  if (cleaned.length === 18) {
    return `${cleaned.slice(0, 6)}**********${cleaned.slice(-2)}`
  }
  return maskMiddle(cleaned, 4, 4)
}

function maskSensitiveFields(obj, additionalFields = []) {
  if (!obj) return obj
  
  const fieldsToMask = [...SENSITIVE_FIELDS, ...additionalFields]
  
  if (Array.isArray(obj)) {
    return obj.map(item => maskSensitiveFields(item, additionalFields))
  }
  
  if (typeof obj === 'object') {
    const result = {}
    
    for (const [key, value] of Object.entries(obj)) {
      const lowerKey = key.toLowerCase()
      
      if (fieldsToMask.some(field => lowerKey.includes(field.toLowerCase()))) {
        if (typeof value === 'string' && value.length > 0) {
          result[key] = '******'
        } else {
          result[key] = value
        }
      } else if (typeof value === 'object' && value !== null) {
        result[key] = maskSensitiveFields(value, additionalFields)
      } else {
        result[key] = value
      }
    }
    
    return result
  }
  
  return obj
}

function maskUserResponse(user, additionalFields = []) {
  if (!user) return null
  
  const masked = maskSensitiveFields(user, additionalFields)
  
  if (masked.email) {
    masked.email = maskEmail(masked.email)
  }
  
  if (masked.phone) {
    masked.phone = maskPhone(masked.phone)
  }
  
  delete masked.password
  delete masked.token
  delete masked.access_token
  delete masked.refresh_token
  delete masked.secret
  
  return masked
}

function generateRandomToken(length = 32) {
  return crypto.randomBytes(Math.ceil(length / 2)).toString('hex').slice(0, length)
}

function hashData(data, algorithm = 'sha256') {
  return crypto
    .createHash(algorithm)
    .update(data + JWT_SECRET)
    .digest('hex')
}

function verifyHash(data, hash, algorithm = 'sha256') {
  const computedHash = hashData(data, algorithm)
  return crypto.timingSafeEqual(Buffer.from(computedHash), Buffer.from(hash))
}

function generateRequestId() {
  return `${Date.now()}-${generateRandomToken(8)}`
}

function sanitizeInput(input, options = {}) {
  if (input === null || input === undefined) return input
  
  if (typeof input === 'string') {
    let sanitized = input.trim()
    
    if (options.removeScript !== false) {
      sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    }
    
    if (options.escapeHtml !== false) {
      sanitized = sanitized
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
    }
    
    if (options.maxLength && sanitized.length > options.maxLength) {
      sanitized = sanitized.slice(0, options.maxLength)
    }
    
    return sanitized
  }
  
  if (Array.isArray(input)) {
    return input.map(item => sanitizeInput(item, options))
  }
  
  if (typeof input === 'object') {
    const result = {}
    for (const [key, value] of Object.entries(input)) {
      result[key] = sanitizeInput(value, options)
    }
    return result
  }
  
  return input
}

function validateAndSanitize(value, schema) {
  const result = {
    valid: true,
    value: value,
    errors: []
  }
  
  if (schema.required && (value === null || value === undefined || value === '')) {
    result.valid = false
    result.errors.push(schema.message || '该字段为必填项')
    return result
  }
  
  if (value === null || value === undefined) return result
  
  if (schema.type) {
    const actualType = Array.isArray(value) ? 'array' : typeof value
    if (actualType !== schema.type) {
      result.valid = false
      result.errors.push(schema.typeMessage || `类型错误，应为 ${schema.type}`)
      return result
    }
  }
  
  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      result.valid = false
      result.errors.push(schema.minLengthMessage || `最小长度为 ${schema.minLength} 个字符`)
    }
    
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      result.valid = false
      result.errors.push(schema.maxLengthMessage || `最大长度为 ${schema.maxLength} 个字符`)
    }
    
    if (schema.pattern && !schema.pattern.test(value)) {
      result.valid = false
      result.errors.push(schema.patternMessage || '格式不正确')
    }
    
    if (schema.enum && !schema.enum.includes(value)) {
      result.valid = false
      result.errors.push(`值必须为 ${schema.enum.join(', ')} 之一`)
    }
    
    if (schema.trim !== false) {
      result.value = value.trim()
    }
    
    if (schema.sanitize !== false) {
      result.value = sanitizeInput(result.value, {
        removeScript: schema.removeScript,
        escapeHtml: schema.escapeHtml
      })
    }
  }
  
  if (typeof value === 'number' || (!isNaN(Number(value)) && value !== '')) {
    const numValue = Number(value)
    
    if (schema.min !== undefined && numValue < schema.min) {
      result.valid = false
      result.errors.push(`最小值为 ${schema.min}`)
    }
    
    if (schema.max !== undefined && numValue > schema.max) {
      result.valid = false
      result.errors.push(`最大值为 ${schema.max}`)
    }
    
    if (schema.integer && !Number.isInteger(numValue)) {
      result.valid = false
      result.errors.push('必须为整数')
    }
    
    result.value = numValue
  }
  
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      result.valid = false
      result.errors.push(`最少需要 ${schema.minItems} 项`)
    }
    
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      result.valid = false
      result.errors.push(`最多允许 ${schema.maxItems} 项`)
    }
    
    if (schema.uniqueItems) {
      const unique = [...new Set(value.map(JSON.stringify))]
      if (unique.length !== value.length) {
        result.valid = false
        result.errors.push('不能有重复项')
      }
    }
  }
  
  return result
}

module.exports = {
  maskEmail,
  maskPhone,
  maskMiddle,
  maskIdCard,
  maskSensitiveFields,
  maskUserResponse,
  generateRandomToken,
  hashData,
  verifyHash,
  generateRequestId,
  sanitizeInput,
  validateAndSanitize,
  SENSITIVE_FIELDS
}
