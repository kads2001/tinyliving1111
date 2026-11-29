/**
 * THE GLASS HOUSE ESTATE · VILLA OWNER ADMIN DASHBOARD SCRIPT
 * Authentication, Booking Approvals/Rejections, Date Blocking, Rate Management
 */

document.addEventListener('DOMContentLoaded', () => {
  const loginSection = document.getElementById('adminLoginSection');
  const dashboardSection = document.getElementById('adminDashboardSection');
  const loginForm = document.getElementById('adminLoginForm');
  const loginError = document.getElementById('loginErrorMsg');
  const btnLogout = document.getElementById('adminLogoutBtn');

  let adminToken = localStorage.getItem('villa_admin_token') || null;

  if (adminToken) {
    showDashboard();
  } else {
    showLogin();
  }

  function showLogin() {
    if (loginSection) loginSection.style.display = 'block';
    if (dashboardSection) dashboardSection.style.display = 'none';
  }

  function showDashboard() {
    if (loginSection) loginSection.style.display = 'none';
    if (dashboardSection) dashboardSection.style.display = 'block';
    loadDashboardData();
  }

  // Login handler
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const password = document.getElementById('adminPasswordInput')?.value;
      loginError.textContent = '';

      try {
        const res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password })
        });
        const data = await res.json();
        if (res.ok && data.token) {
          adminToken = data.token;
          localStorage.setItem('villa_admin_token', adminToken);
          showDashboard();
        } else {
          loginError.textContent = data.error || 'Authentication failed.';
        }
      } catch (err) {
        loginError.textContent = 'Network error connecting to estate server.';
      }
    });
  }

  // Logout handler
  if (btnLogout) {
    btnLogout.addEventListener('click', () => {
      adminToken = null;
      localStorage.removeItem('villa_admin_token');
      showLogin();
    });
  }

  // Load Dashboard Data
  async function loadDashboardData() {
    await Promise.all([loadStats(), loadBookings(), loadRates(), loadBlockedDates()]);
  }

  // 1. Stats
  async function loadStats() {
    try {
      const res = await fetch('/api/admin/stats', {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      if (res.status === 401) return showLogin();
      const data = await res.json();
      const s = data.stats;

      document.getElementById('statTotalBookings').textContent = s.totalBookings;
      document.getElementById('statConfirmed').textContent = s.confirmed;
      document.getElementById('statPending').textContent = s.pending;
      document.getElementById('statUpcoming').textContent = s.upcomingCheckins;
      document.getElementById('statRevenue').textContent = `₹ ${s.estimatedRevenue.toLocaleString('en-IN')}`;
    } catch (err) {
      console.error('Stats load error:', err);
    }
  }

  // 2. Bookings Table
  let allBookings = [];
  async function loadBookings() {
    try {
      const res = await fetch('/api/admin/bookings', {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      if (res.status === 401) return showLogin();
      const data = await res.json();
      allBookings = data.bookings || [];
      renderBookingsTable(allBookings);
    } catch (err) {
      console.error('Bookings load error:', err);
    }
  }

  function renderBookingsTable(bookings) {
    const tbody = document.getElementById('bookingsTableBody');
    if (!tbody) return;

    if (bookings.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; padding: 40px; color: var(--text-muted);">No booking requests found.</td></tr>`;
      return;
    }

    tbody.innerHTML = bookings.map(b => {
      let statusBadge = '';
      if (b.status === 'confirmed') statusBadge = '<span style="background: #243B30; color: #F5F2EA; padding: 4px 10px; font-size: 0.6875rem; font-weight: 600; text-transform: uppercase;">CONFIRMED</span>';
      else if (b.status === 'pending') statusBadge = '<span style="background: #D8CDBB; color: #252824; padding: 4px 10px; font-size: 0.6875rem; font-weight: 600; text-transform: uppercase;">PENDING</span>';
      else if (b.status === 'rejected') statusBadge = '<span style="background: #E58888; color: #252824; padding: 4px 10px; font-size: 0.6875rem; font-weight: 600; text-transform: uppercase;">REJECTED</span>';
      else statusBadge = '<span style="background: #888; color: #FFF; padding: 4px 10px; font-size: 0.6875rem; font-weight: 600; text-transform: uppercase;">CANCELLED</span>';

      return `
        <tr style="border-bottom: 1px solid var(--border-light); font-size: 0.875rem;">
          <td style="padding: 16px 12px; font-family: monospace; font-weight: 600; color: var(--color-forest);">${b.refId}</td>
          <td style="padding: 16px 12px;">
            <strong>${b.guestName}</strong><br>
            <span style="font-size: 0.75rem; color: var(--text-muted);">${b.phone}</span>
          </td>
          <td style="padding: 16px 12px;">${b.checkIn} → ${b.checkOut} (${b.nights}n)</td>
          <td style="padding: 16px 12px;">${b.totalGuests} Guests (${b.adults}A, ${b.children}C)</td>
          <td style="padding: 16px 12px; font-weight: 600;">₹ ${(b.totalAmount || 0).toLocaleString('en-IN')}</td>
          <td style="padding: 16px 12px;">${statusBadge}</td>
          <td style="padding: 16px 12px; max-width: 200px; font-size: 0.75rem; color: var(--text-muted);">${b.notes || '—'}</td>
          <td style="padding: 16px 12px; white-space: nowrap;">
            ${b.status === 'pending' ? `
              <button type="button" class="action-btn-confirm" data-id="${b.id}" style="background: #243B30; color: #FFF; padding: 6px 12px; font-size: 0.6875rem; font-weight: 600; margin-right: 6px; cursor: pointer;">CONFIRM</button>
              <button type="button" class="action-btn-reject" data-id="${b.id}" style="background: transparent; border: 1px solid #888; padding: 6px 12px; font-size: 0.6875rem; cursor: pointer;">REJECT</button>
            ` : b.status === 'confirmed' ? `
              <button type="button" class="action-btn-cancel" data-id="${b.id}" style="background: transparent; border: 1px solid #E58888; color: #A43; padding: 6px 12px; font-size: 0.6875rem; cursor: pointer;">CANCEL STAY</button>
            ` : `—`}
          </td>
        </tr>
      `;
    }).join('');

    // Attach Action Listeners
    tbody.querySelectorAll('.action-btn-confirm').forEach(btn => {
      btn.addEventListener('click', () => updateBookingStatus(btn.dataset.id, 'confirmed'));
    });
    tbody.querySelectorAll('.action-btn-reject').forEach(btn => {
      btn.addEventListener('click', () => updateBookingStatus(btn.dataset.id, 'rejected'));
    });
    tbody.querySelectorAll('.action-btn-cancel').forEach(btn => {
      btn.addEventListener('click', () => updateBookingStatus(btn.dataset.id, 'cancelled'));
    });
  }

  async function updateBookingStatus(bookingId, status) {
    if (!confirm(`Are you sure you want to change this reservation to ${status.toUpperCase()}?`)) return;

    try {
      const res = await fetch(`/api/admin/bookings/${bookingId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({ status })
      });
      const data = await res.json();

      if (res.ok) {
        loadDashboardData();
      } else {
        alert(data.error || 'Failed to update reservation status.');
      }
    } catch (err) {
      alert('Error updating reservation.');
    }
  }

  // Filter Bookings Search & Status
  const searchInput = document.getElementById('bookingSearchInput');
  const statusFilter = document.getElementById('bookingStatusFilter');

  function filterBookings() {
    const query = (searchInput?.value || '').toLowerCase();
    const status = statusFilter?.value || 'all';

    const filtered = allBookings.filter(b => {
      const matchesQuery = b.guestName.toLowerCase().includes(query) || b.refId.toLowerCase().includes(query) || b.phone.includes(query);
      const matchesStatus = (status === 'all') || (b.status === status);
      return matchesQuery && matchesStatus;
    });

    renderBookingsTable(filtered);
  }

  if (searchInput) searchInput.addEventListener('input', filterBookings);
  if (statusFilter) statusFilter.addEventListener('change', filterBookings);

  // 3. Pricing Configuration
  async function loadRates() {
    try {
      const res = await fetch('/api/availability');
      const data = await res.json();
      if (data.rates) {
        document.getElementById('rateWeekday').value = data.rates.weekday;
        document.getElementById('rateWeekend').value = data.rates.weekend;
        document.getElementById('rateExtraGuest').value = data.rates.extraGuest;
      }
    } catch (err) {}
  }

  const pricingForm = document.getElementById('adminPricingForm');
  if (pricingForm) {
    pricingForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        weekday: parseInt(document.getElementById('rateWeekday').value, 10),
        weekend: parseInt(document.getElementById('rateWeekend').value, 10),
        extraGuest: parseInt(document.getElementById('rateExtraGuest').value, 10)
      };

      try {
        const res = await fetch('/api/admin/pricing', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`
          },
          body: JSON.stringify(payload)
        });
        if (res.ok) {
          alert('Villa rates updated successfully!');
        }
      } catch (err) {
        alert('Failed to update rates.');
      }
    });
  }

  // 4. Blocked Dates Manager
  async function loadBlockedDates() {
    try {
      const res = await fetch('/api/availability');
      const data = await res.json();
      const list = document.getElementById('adminBlockedDatesList');
      if (!list) return;

      const blocked = data.blockedDates || [];
      if (blocked.length === 0) {
        list.innerHTML = `<span style="font-size: 0.8125rem; color: var(--text-muted);">No manual maintenance blocks set.</span>`;
        return;
      }

      list.innerHTML = blocked.map(d => `
        <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: var(--bg-bone); border: 1px solid var(--border-medium); font-size: 0.8125rem;">
          <span><strong>${d}</strong> · Property Maintenance</span>
          <button type="button" class="btn-unblock-date" data-date="${d}" style="color: #A43; font-weight: 600; cursor: pointer;">UNBLOCK</button>
        </div>
      `).join('');

      list.querySelectorAll('.btn-unblock-date').forEach(btn => {
        btn.addEventListener('click', () => toggleBlockDate(btn.dataset.date, 'unblock'));
      });
    } catch (err) {}
  }

  async function toggleBlockDate(dateStr, action) {
    try {
      const res = await fetch('/api/admin/dates/block', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({ dates: [dateStr], action })
      });
      if (res.ok) {
        loadDashboardData();
      }
    } catch (err) {}
  }

  const blockDateForm = document.getElementById('adminBlockDateForm');
  if (blockDateForm) {
    blockDateForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = document.getElementById('blockDateInput')?.value;
      if (d) toggleBlockDate(d, 'block');
    });
  }
});
