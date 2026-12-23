/**
 * THE GLASS HOUSE ESTATE · INTERACTIVE AVAILABILITY CALENDAR
 * Functional Date-Range Selection, Past-Date Disabling, Concurrency & Overlap Checking
 */

class VillaCalendar {
  constructor(options = {}) {
    this.container = document.querySelector(options.container || '#villaCalendar');
    this.checkInInput = document.querySelector(options.checkInInput || '#checkInDate');
    this.checkOutInput = document.querySelector(options.checkOutInput || '#checkOutDate');
    this.summaryContainer = document.querySelector(options.summaryContainer || '#bookingReceipt');
    this.guestsInput = document.querySelector(options.guestsInput || '#totalGuestsSelect');

    this.currentMonth = new Date().getMonth();
    this.currentYear = new Date().getFullYear();

    this.selectedCheckIn = null;
    this.selectedCheckOut = null;

    this.bookedDates = new Set();
    this.blockedDates = new Set();
    this.rates = {
      weekday: 28000,
      weekend: 38000,
      extraGuest: 2500,
      baseGuests: 8,
      cleaningFee: 2000,
      taxesPercent: 12
    };

    this.monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    this.init();
  }

  async init() {
    if (!this.container) return;
    await this.fetchAvailability();
    this.render();
    this.bindEvents();
  }

  async fetchAvailability() {
    try {
      const res = await fetch('/api/availability');
      if (res.ok) {
        const data = await res.json();
        this.bookedDates = new Set(data.bookedDates || []);
        this.blockedDates = new Set(data.blockedDates || []);
        if (data.rates) this.rates = data.rates;
      }
    } catch (err) {
      console.warn('Using offline availability cache:', err);
    }
  }

  formatDate(year, month, day) {
    const mm = String(month + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    return `${year}-${mm}-${dd}`;
  }

  isPastDate(dateStr) {
    const today = new Date().toISOString().split('T')[0];
    return dateStr < today;
  }

  isBooked(dateStr) {
    return this.bookedDates.has(dateStr);
  }

  isBlocked(dateStr) {
    return this.blockedDates.has(dateStr);
  }

  prevMonth() {
    const today = new Date();
    if (this.currentYear === today.getFullYear() && this.currentMonth <= today.getMonth()) {
      return; // Do not navigate before current month
    }
    this.currentMonth--;
    if (this.currentMonth < 0) {
      this.currentMonth = 11;
      this.currentYear--;
    }
    this.render();
  }

  nextMonth() {
    this.currentMonth++;
    if (this.currentMonth > 11) {
      this.currentMonth = 0;
      this.currentYear++;
    }
    this.render();
  }

  selectDate(dateStr) {
    if (this.isPastDate(dateStr) || this.isBooked(dateStr) || this.isBlocked(dateStr)) {
      return;
    }

    if (!this.selectedCheckIn || (this.selectedCheckIn && this.selectedCheckOut)) {
      // First click: select check-in
      this.selectedCheckIn = dateStr;
      this.selectedCheckOut = null;
    } else if (this.selectedCheckIn && !this.selectedCheckOut) {
      // Second click: select check-out
      if (dateStr <= this.selectedCheckIn) {
        // Reset to new check-in
        this.selectedCheckIn = dateStr;
        this.selectedCheckOut = null;
      } else {
        // Verify no booked dates in-between!
        const range = this.getDatesInRange(this.selectedCheckIn, dateStr);
        let hasConflict = false;
        for (const d of range) {
          if (this.isBooked(d) || this.isBlocked(d)) {
            hasConflict = true;
            break;
          }
        }

        if (hasConflict) {
          alert('Selected date range overlaps with an existing reservation or maintenance block. Please select available consecutive dates.');
          this.selectedCheckIn = dateStr;
          this.selectedCheckOut = null;
        } else {
          this.selectedCheckOut = dateStr;
        }
      }
    }

    this.updateInputs();
    this.updateSummary();
    this.render();
  }

  getDatesInRange(startDateStr, endDateStr) {
    const dates = [];
    let curr = new Date(startDateStr);
    const end = new Date(endDateStr);
    while (curr < end) {
      dates.push(curr.toISOString().split('T')[0]);
      curr.setDate(curr.getDate() + 1);
    }
    return dates;
  }

  updateInputs() {
    if (this.checkInInput && this.selectedCheckIn) {
      this.checkInInput.value = this.selectedCheckIn;
    }
    if (this.checkOutInput && this.selectedCheckOut) {
      this.checkOutInput.value = this.selectedCheckOut;
    }
  }

  updateSummary() {
    if (!this.summaryContainer) return;

    if (!this.selectedCheckIn || !this.selectedCheckOut) {
      this.summaryContainer.innerHTML = `
        <div style="text-align: center; color: rgba(245,242,234,0.6); padding: 20px 0;">
          <span>Select your Check-In and Check-Out dates on the calendar to view live availability & pricing.</span>
        </div>
      `;
      return;
    }

    const guests = this.guestsInput ? parseInt(this.guestsInput.value, 10) || 8 : 8;
    const dates = this.getDatesInRange(this.selectedCheckIn, this.selectedCheckOut);
    const nights = dates.length;
    let subtotal = 0;

    dates.forEach(d => {
      const day = new Date(d).getDay();
      const isWeekend = (day === 0 || day === 5 || day === 6);
      subtotal += isWeekend ? this.rates.weekend : this.rates.weekday;
    });

    const extraGuests = Math.max(0, guests - this.rates.baseGuests);
    const extraGuestTotal = extraGuests * this.rates.extraGuest * nights;
    const cleaningFee = this.rates.cleaningFee || 2000;
    const taxes = Math.round((subtotal + extraGuestTotal + cleaningFee) * (this.rates.taxesPercent / 100));
    const total = subtotal + extraGuestTotal + cleaningFee + taxes;

    this.summaryContainer.innerHTML = `
      <div class="summary-line">
        <span>Dates</span>
        <strong>${this.selectedCheckIn} to ${this.selectedCheckOut}</strong>
      </div>
      <div class="summary-line">
        <span>Duration & Guests</span>
        <span>${nights} Night${nights > 1 ? 's' : ''} · ${guests} Guests</span>
      </div>
      <div class="summary-line">
        <span>Base Villa Rental</span>
        <span>₹ ${subtotal.toLocaleString('en-IN')}</span>
      </div>
      ${extraGuests > 0 ? `
      <div class="summary-line">
        <span>Extra Guests (${extraGuests} × ₹${this.rates.extraGuest}/nt)</span>
        <span>₹ ${extraGuestTotal.toLocaleString('en-IN')}</span>
      </div>` : ''}
      <div class="summary-line">
        <span>Private Pool & Sanitization Fee</span>
        <span>₹ ${cleaningFee.toLocaleString('en-IN')}</span>
      </div>
      <div class="summary-line">
        <span>GST (${this.rates.taxesPercent}%)</span>
        <span>₹ ${taxes.toLocaleString('en-IN')}</span>
      </div>
      <div class="summary-line total">
        <span>Estimated Total</span>
        <span>₹ ${total.toLocaleString('en-IN')}</span>
      </div>
    `;
  }

  render() {
    if (!this.container) return;

    const firstDayIndex = new Date(this.currentYear, this.currentMonth, 1).getDay();
    const daysInMonth = new Date(this.currentYear, this.currentMonth + 1, 0).getDate();

    let html = `
      <div class="calendar-header-nav">
        <h3 class="calendar-month-label">${this.monthNames[this.currentMonth]} ${this.currentYear}</h3>
        <div style="display: flex; gap: 8px;">
          <button type="button" class="cal-nav-btn" id="calPrevMonth" aria-label="Previous Month">← PREV</button>
          <button type="button" class="cal-nav-btn" id="calNextMonth" aria-label="Next Month">NEXT →</button>
        </div>
      </div>

      <div class="cal-weekdays-row">
        <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
      </div>

      <div class="cal-days-grid">
    `;

    // Blank cells before the 1st of month
    for (let i = 0; i < firstDayIndex; i++) {
      html += `<div class="cal-day-cell disabled" style="opacity: 0.1;"></div>`;
    }

    // Days of month
    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = this.formatDate(this.currentYear, this.currentMonth, day);
      const isPast = this.isPastDate(dateStr);
      const isBooked = this.isBooked(dateStr);
      const isBlocked = this.isBlocked(dateStr);
      const isCheckIn = (dateStr === this.selectedCheckIn);
      const isCheckOut = (dateStr === this.selectedCheckOut);
      const inRange = (this.selectedCheckIn && this.selectedCheckOut && dateStr > this.selectedCheckIn && dateStr < this.selectedCheckOut);

      let classes = ['cal-day-cell'];
      let title = dateStr;

      if (isPast) {
        classes.push('disabled');
        title += ' (Past Date)';
      } else if (isBooked) {
        classes.push('booked');
        title += ' (Reserved)';
      } else if (isBlocked) {
        classes.push('booked');
        title += ' (Property Maintenance)';
      }

      if (isCheckIn) classes.push('selected-checkin');
      if (isCheckOut) classes.push('selected-checkout');
      if (inRange) classes.push('in-range');

      html += `
        <div class="${classes.join(' ')}" data-date="${dateStr}" title="${title}">
          <span>${day}</span>
        </div>
      `;
    }

    html += `
      </div>

      <div class="cal-legend-row">
        <div class="legend-item">
          <span class="legend-dot" style="background-color: rgba(255, 255, 255, 0.16); border: 1px solid rgba(255, 255, 255, 0.45);"></span>
          <span>Available</span>
        </div>
        <div class="legend-item">
          <span class="legend-dot" style="background-color: #E58888;"></span>
          <span>Reserved / Closed</span>
        </div>
        <div class="legend-item">
          <span class="legend-dot" style="background-color: var(--color-gold); border: 1px solid var(--color-gold-light);"></span>
          <span>Selected Range</span>
        </div>
      </div>
    `;

    this.container.innerHTML = html;

    // Attach listeners
    this.container.querySelector('#calPrevMonth')?.addEventListener('click', () => this.prevMonth());
    this.container.querySelector('#calNextMonth')?.addEventListener('click', () => this.nextMonth());

    this.container.querySelectorAll('.cal-day-cell[data-date]').forEach(cell => {
      cell.addEventListener('click', () => {
        const dateStr = cell.getAttribute('data-date');
        this.selectDate(dateStr);
      });
    });
  }

  bindEvents() {
    if (this.guestsInput) {
      this.guestsInput.addEventListener('change', () => this.updateSummary());
    }
  }
}

window.VillaCalendar = VillaCalendar;
