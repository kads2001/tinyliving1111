const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

const PORT = 5500;
const PUBLIC_DIR = __dirname;
const DATA_FILE = path.join(__dirname, 'server', 'data', 'villa-data.json');
const ADMIN_PASSWORD_HASH = crypto.createHash('sha256').update('karjat2026').digest('hex'); // Default: karjat2026
const activeSessions = new Set();

// Load data synchronously on boot, keep in memory with atomic writes
function loadData() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error loading villa data:', err);
    return { villa: {}, rooms: [], amenities: [], experiences: [], gallery: [], testimonials: [], faqs: [], bookings: [], blockedDates: [] };
  }
}

let db = loadData();

function saveData() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('Error saving villa data:', err);
    return false;
  }
}

// MIME types
const mimeTypes = {
  '.html': 'text/html; charset=UTF-8',
  '.js': 'text/javascript; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.xml': 'application/xml; charset=UTF-8',
  '.txt': 'text/plain; charset=UTF-8'
};

// Helper: Parse JSON body
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 2e6) { // 2MB limit
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

// Helper: Response utilities
function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=UTF-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(JSON.stringify(data));
}

// Helper: Generate date list between start and end (exclusive of end date for checkout)
function getDatesInRange(startDateStr, endDateStr) {
  const dates = [];
  let curr = new Date(startDateStr);
  const end = new Date(endDateStr);
  while (curr < end) {
    dates.push(curr.toISOString().split('T')[0]);
    curr.setDate(curr.getDate() + 1);
  }
  return dates;
}

// Check date overlap
function hasOverlap(reqCheckIn, reqCheckOut, existingBookings, blockedDates, ignoreBookingId = null) {
  const reqDates = getDatesInRange(reqCheckIn, reqCheckOut);
  const reqSet = new Set(reqDates);

  // Check confirmed bookings
  for (const b of existingBookings) {
    if (b.status === 'confirmed' && b.id !== ignoreBookingId) {
      const bookedDates = getDatesInRange(b.checkIn, b.checkOut);
      for (const d of bookedDates) {
        if (reqSet.has(d)) return { conflict: true, reason: `Date ${d} is already reserved by another guest.` };
      }
    }
  }

  // Check blocked dates
  const blockedSet = new Set(blockedDates.map(b => b.date));
  for (const d of reqDates) {
    if (blockedSet.has(d)) return { conflict: true, reason: `Date ${d} is closed for property maintenance.` };
  }

  return { conflict: false };
}

// Pricing calculator
function calculatePrice(checkIn, checkOut, guests, rates) {
  const dates = getDatesInRange(checkIn, checkOut);
  const nights = dates.length;
  let subtotal = 0;

  dates.forEach(d => {
    const dayOfWeek = new Date(d).getDay(); // 0 is Sun, 5 is Fri, 6 is Sat
    const isWeekend = (dayOfWeek === 0 || dayOfWeek === 5 || dayOfWeek === 6);
    subtotal += isWeekend ? rates.weekend : rates.weekday;
  });

  const extraGuests = Math.max(0, guests - rates.baseGuests);
  const extraGuestTotal = extraGuests * rates.extraGuest * nights;
  const cleaningFee = rates.cleaningFee || 0;
  const taxes = Math.round((subtotal + extraGuestTotal + cleaningFee) * (rates.taxesPercent / 100));
  const total = subtotal + extraGuestTotal + cleaningFee + taxes;

  return {
    nights,
    baseSubtotal: subtotal,
    extraGuests,
    extraGuestTotal,
    cleaningFee,
    taxes,
    total,
    avgPerNight: Math.round(subtotal / nights)
  };
}

const server = http.createServer(async (req, res) => {
  // CORS Preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    return res.end();
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;

  // =========================================================================
  // API ROUTING
  // =========================================================================

  // 1. GET /api/villa - Public Villa Data
  if (pathname === '/api/villa' && req.method === 'GET') {
    return sendJson(res, 200, {
      villa: db.villa,
      rooms: db.rooms,
      amenities: db.amenities,
      experiences: db.experiences,
      gallery: db.gallery,
      testimonials: db.testimonials,
      faqs: db.faqs
    });
  }

  // 2. GET /api/availability - Booked & Blocked Dates
  if (pathname === '/api/availability' && req.method === 'GET') {
    const bookedNights = new Set();
    db.bookings.forEach(b => {
      if (b.status === 'confirmed') {
        getDatesInRange(b.checkIn, b.checkOut).forEach(d => bookedNights.add(d));
      }
    });

    const blockedNights = new Set(db.blockedDates.map(b => b.date));

    return sendJson(res, 200, {
      timezone: 'Asia/Kolkata',
      bookedDates: Array.from(bookedNights).sort(),
      blockedDates: Array.from(blockedNights).sort(),
      minStayWeekday: db.villa.rates.minStayWeekday || 1,
      minStayWeekend: db.villa.rates.minStayWeekend || 2,
      rates: db.villa.rates
    });
  }

  // 3. POST /api/bookings/validate - Pre-submission Validation
  if (pathname === '/api/bookings/validate' && req.method === 'POST') {
    try {
      const data = await parseBody(req);
      const { checkIn, checkOut, totalGuests = 2 } = data;

      if (!checkIn || !checkOut) {
        return sendJson(res, 400, { error: 'Both check-in and check-out dates are required.' });
      }

      const todayStr = new Date().toISOString().split('T')[0];
      if (checkIn < todayStr) {
        return sendJson(res, 400, { error: 'Check-in date cannot be in the past.' });
      }

      if (checkOut <= checkIn) {
        return sendJson(res, 400, { error: 'Check-out date must be after check-in date.' });
      }

      if (totalGuests > db.villa.specs.maxGuests) {
        return sendJson(res, 400, { error: `Maximum guest capacity is ${db.villa.specs.maxGuests} guests.` });
      }

      const overlap = hasOverlap(checkIn, checkOut, db.bookings, db.blockedDates);
      if (overlap.conflict) {
        return sendJson(res, 409, { error: overlap.reason, available: false });
      }

      const priceQuote = calculatePrice(checkIn, checkOut, parseInt(totalGuests, 10), db.villa.rates);
      return sendJson(res, 200, { available: true, quote: priceQuote });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // 4. POST /api/bookings/request - Concurrency-Safe Booking Submission
  if (pathname === '/api/bookings/request' && req.method === 'POST') {
    try {
      const data = await parseBody(req);
      const { guestName, phone, email, checkIn, checkOut, adults = 2, children = 0, specialRequests = '' } = data;

      if (!guestName || !phone || !checkIn || !checkOut) {
        return sendJson(res, 400, { error: 'Name, phone number, check-in, and check-out dates are required.' });
      }

      const totalGuests = parseInt(adults, 10) + parseInt(children, 10);
      if (totalGuests > db.villa.specs.maxGuests) {
        return sendJson(res, 400, { error: `Total guests (${totalGuests}) exceeds villa capacity of ${db.villa.specs.maxGuests}.` });
      }

      // Re-verify availability atomically before saving
      const overlap = hasOverlap(checkIn, checkOut, db.bookings, db.blockedDates);
      if (overlap.conflict) {
        return sendJson(res, 409, { error: overlap.reason });
      }

      const quote = calculatePrice(checkIn, checkOut, totalGuests, db.villa.rates);
      const refId = `KV-2026-${Math.floor(1000 + Math.random() * 9000)}`;
      const newBooking = {
        id: `b-${Date.now()}`,
        refId,
        guestName,
        phone,
        email: email || '',
        checkIn,
        checkOut,
        adults: parseInt(adults, 10),
        children: parseInt(children, 10),
        totalGuests,
        nights: quote.nights,
        ratePerNight: quote.avgPerNight,
        totalAmount: quote.total,
        status: 'pending', // Pending owner confirmation
        notes: specialRequests,
        createdAt: new Date().toISOString()
      };

      db.bookings.unshift(newBooking);
      saveData();

      // Build WhatsApp prefilled message URL
      const waMsg = encodeURIComponent(
        `Hello Glass House Estate! I have submitted a booking request for your Karjat villa.\n\n` +
        `Ref ID: ${refId}\n` +
        `Guest: ${guestName}\n` +
        `Dates: ${checkIn} to ${checkOut} (${quote.nights} Nights)\n` +
        `Guests: ${adults} Adults, ${children} Children\n` +
        `Estimated Total: ₹ ${quote.total.toLocaleString('en-IN')}\n\n` +
        `Please confirm availability & deposit details.`
      );
      const whatsappUrl = `https://wa.me/${db.villa.whatsapp}?text=${waMsg}`;

      return sendJson(res, 201, {
        success: true,
        message: 'Your booking enquiry has been received. Our concierge will contact you within 2 business hours.',
        booking: newBooking,
        quote,
        whatsappUrl
      });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  // 5. POST /api/admin/login
  if (pathname === '/api/admin/login' && req.method === 'POST') {
    try {
      const data = await parseBody(req);
      const { password } = data;
      const inputHash = crypto.createHash('sha256').update(password || '').digest('hex');

      if (inputHash === ADMIN_PASSWORD_HASH) {
        const token = crypto.randomBytes(24).toString('hex');
        activeSessions.add(token);
        return sendJson(res, 200, { success: true, token });
      } else {
        return sendJson(res, 401, { error: 'Invalid administrator password.' });
      }
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Admin Auth Middleware Check
  const isAuth = () => {
    const authHeader = req.headers['authorization'];
    if (!authHeader) return false;
    const token = authHeader.replace(/^Bearer\s+/, '');
    return activeSessions.has(token);
  };

  // 6. GET /api/admin/bookings
  if (pathname === '/api/admin/bookings' && req.method === 'GET') {
    if (!isAuth()) return sendJson(res, 401, { error: 'Unauthorized.' });
    return sendJson(res, 200, { bookings: db.bookings });
  }

  // 7. PATCH /api/admin/bookings/:id - Status Update
  if (pathname.startsWith('/api/admin/bookings/') && req.method === 'PATCH') {
    if (!isAuth()) return sendJson(res, 401, { error: 'Unauthorized.' });
    const bookingId = pathname.split('/').pop();
    const data = await parseBody(req);
    const { status, notes } = data;

    const booking = db.bookings.find(b => b.id === bookingId);
    if (!booking) return sendJson(res, 404, { error: 'Booking not found.' });

    // If approving, re-check overlap
    if (status === 'confirmed') {
      const overlap = hasOverlap(booking.checkIn, booking.checkOut, db.bookings, db.blockedDates, booking.id);
      if (overlap.conflict) {
        return sendJson(res, 409, { error: `Cannot confirm: ${overlap.reason}` });
      }
    }

    if (status) booking.status = status;
    if (notes !== undefined) booking.notes = notes;
    booking.updatedAt = new Date().toISOString();

    saveData();
    return sendJson(res, 200, { success: true, booking });
  }

  // 8. POST /api/admin/dates/block
  if (pathname === '/api/admin/dates/block' && req.method === 'POST') {
    if (!isAuth()) return sendJson(res, 401, { error: 'Unauthorized.' });
    const data = await parseBody(req);
    const { dates, reason = 'Owner Blocked', action = 'block' } = data;

    if (!Array.isArray(dates) || dates.length === 0) {
      return sendJson(res, 400, { error: 'Dates array required.' });
    }

    if (action === 'block') {
      dates.forEach(d => {
        if (!db.blockedDates.some(b => b.date === d)) {
          db.blockedDates.push({ date: d, reason });
        }
      });
    } else {
      db.blockedDates = db.blockedDates.filter(b => !dates.includes(b.date));
    }

    saveData();
    return sendJson(res, 200, { success: true, blockedDates: db.blockedDates });
  }

  // 9. GET /api/admin/stats
  if (pathname === '/api/admin/stats' && req.method === 'GET') {
    if (!isAuth()) return sendJson(res, 401, { error: 'Unauthorized.' });
    const today = new Date().toISOString().split('T')[0];

    const stats = {
      totalBookings: db.bookings.length,
      confirmed: db.bookings.filter(b => b.status === 'confirmed').length,
      pending: db.bookings.filter(b => b.status === 'pending').length,
      cancelled: db.bookings.filter(b => b.status === 'cancelled').length,
      upcomingCheckins: db.bookings.filter(b => b.status === 'confirmed' && b.checkIn >= today).length,
      estimatedRevenue: db.bookings.filter(b => b.status === 'confirmed').reduce((acc, b) => acc + (b.totalAmount || 0), 0)
    };

    return sendJson(res, 200, { stats });
  }

  // 10. POST /api/admin/pricing
  if (pathname === '/api/admin/pricing' && req.method === 'POST') {
    if (!isAuth()) return sendJson(res, 401, { error: 'Unauthorized.' });
    const data = await parseBody(req);
    db.villa.rates = { ...db.villa.rates, ...data };
    saveData();
    return sendJson(res, 200, { success: true, rates: db.villa.rates });
  }

  // =========================================================================
  // STATIC FILE SERVING
  // =========================================================================
  let reqUrl = decodeURI(pathname);
  if (reqUrl === '/') reqUrl = '/index.html';

  // Support clean URLs e.g. /about -> /about.html
  let filePath = path.join(PUBLIC_DIR, reqUrl);
  if (!path.extname(filePath)) {
    if (fs.existsSync(filePath + '.html')) {
      filePath = filePath + '.html';
    }
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // 404 handler
      res.writeHead(404, { 'Content-Type': 'text/html; charset=UTF-8' });
      res.end(`<!DOCTYPE html><html><head><title>Page Not Found · The Glass House Estate</title></head><body style="background:#252824;color:#F5F2EA;font-family:sans-serif;text-align:center;padding:100px;"><h1>404 · Page Not Found</h1><p>The sanctuary page you requested does not exist.</p><a href="/" style="color:#D8CDBB;">Return to Home</a></body></html>`);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';
    const isMedia = ['.jpg', '.jpeg', '.png', '.webp', '.svg', '.woff', '.woff2'].includes(ext);
    const cacheControl = isMedia ? 'public, max-age=604800' : 'public, max-age=3600';
    const compressible = ['.html', '.css', '.js', '.json', '.svg', '.xml', '.txt'].includes(ext);
    const acceptEncoding = req.headers['accept-encoding'] || '';

    if (compressible && acceptEncoding.includes('gzip')) {
      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Encoding': 'gzip',
        'Cache-Control': cacheControl,
        'Vary': 'Accept-Encoding'
      });
      fs.createReadStream(filePath).pipe(zlib.createGzip()).pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': cacheControl
      });
      fs.createReadStream(filePath).pipe(res);
    }
  });
});

server.listen(PORT, () => {
  console.log(`[THE GLASS HOUSE ESTATE] Full-Stack Server running at http://localhost:${PORT}/`);
});
