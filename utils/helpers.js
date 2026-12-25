const path = require('path');
const fs = require('fs');

const SCHOOL_TIMEZONE = 'Asia/Kolkata';

function formatDate(date, options = {}) {
  if (!date) return '—';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    timeZone: SCHOOL_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...options,
  });
}

function formatDateTime(date) {
  if (!date) return '—';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    timeZone: SCHOOL_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function getDatePartsIST(date) {
  if (!date) return null;
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-IN', {
    timeZone: SCHOOL_TIMEZONE,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).formatToParts(d);
  const map = {};
  parts.forEach((p) => {
    map[p.type] = p.value;
  });
  return {
    day: map.day || '--',
    month: (map.month || '---').toUpperCase(),
    year: map.year || '',
    weekday: map.weekday || '',
    time: map.hour && map.minute ? `${map.hour}:${map.minute} ${(map.dayPeriod || '').toUpperCase()}`.trim() : '',
  };
}

function toInputDate(date) {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
}

function toInputDateTime(date) {
  if (!date) return '';
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function normalizeDateUTC(dateStr) {
  if (!dateStr) {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr).trim());
  if (match) {
    return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  }
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

function parseCommaList(val) {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  return String(val)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function getBaseUrl(req) {
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  if (req) {
    return `${req.protocol}://${req.get('host')}`;
  }
  return `http://localhost:${process.env.PORT || 3000}`;
}

function safeUnlinkPublicFile(publicPath) {
  if (!publicPath || typeof publicPath !== 'string') return;
  if (!publicPath.startsWith('/uploads/')) return;
  const fullPath = path.join(__dirname, '..', 'public', publicPath);
  const uploadsRoot = path.join(__dirname, '..', 'public', 'uploads');
  if (fullPath.startsWith(uploadsRoot)) {
    fs.unlink(fullPath, () => {});
  }
  // Also remove persistent MongoDB-stored upload if present
  try {
    const UploadedFile = require('../models/UploadedFile');
    UploadedFile.deleteOne({ key: publicPath }).catch(() => {});
  } catch (err) {
    // Ignore if DB model cannot be loaded
  }
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function formatFieldValue(field, value) {
  if (value === null || value === undefined || value === '') return '';
  if (field === 'DOB') return toInputDate(value);
  if (Array.isArray(value)) return value.join(', ');
  return String(value);
}

function isValidObjectId(id) {
  return /^[0-9a-fA-F]{24}$/.test(String(id || ''));
}

function getDashboardPathByRole(role) {
  switch (role) {
    case 'admin':
      return '/admin/dashboard';
    case 'faculty':
      return '/faculty/dashboard';
    case 'student':
      return '/student/dashboard';
    default:
      return '/';
  }
}

module.exports = {
  formatDate,
  formatDateTime,
  getDatePartsIST,
  toInputDate,
  toInputDateTime,
  normalizeDateUTC,
  parseCommaList,
  getBaseUrl,
  safeUnlinkPublicFile,
  escapeRegex,
  formatFieldValue,
  isValidObjectId,
  getDashboardPathByRole,
};
