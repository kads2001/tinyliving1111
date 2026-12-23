/**
 * THE GLASS HOUSE ESTATE · BOOKING ENQUIRY & WHATSAPP ENGINE
 * Concurrency validation, Ref ID generation, atomic booking submission
 */

document.addEventListener('DOMContentLoaded', () => {
  const forms = [document.getElementById('villaBookingForm'), document.getElementById('bookingEnquiryForm')].filter(Boolean);
  const btnWhatsApp = document.getElementById('btnWhatsAppInquiry');

  forms.forEach(form => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const btnSubmit = form.querySelector('button[type="submit"]');
      const originalText = btnSubmit.innerHTML;
      btnSubmit.disabled = true;
      btnSubmit.innerHTML = `<span>VERIFYING WITH SANCTUARY...</span>`;

      const guestNameInput = form.querySelector('#guestFullName, #guestName, input[name="guestName"]');
      const phoneInput = form.querySelector('#guestPhone, input[name="phone"]');
      const emailInput = form.querySelector('#guestEmail, input[name="email"]');
      const checkInInput = form.querySelector('#checkInDate, input[name="checkIn"]');
      const checkOutInput = form.querySelector('#checkOutDate, input[name="checkOut"]');
      const adultsSelect = form.querySelector('#adultsCount, select[name="adults"]');
      const childrenSelect = form.querySelector('#childrenCount, select[name="children"]');
      const specialReqsInput = form.querySelector('#specialRequestsText, #specialRequests, textarea[name="specialRequests"]');

      const payload = {
        guestName: guestNameInput?.value.trim(),
        phone: phoneInput?.value.trim(),
        email: emailInput?.value.trim(),
        checkIn: checkInInput?.value,
        checkOut: checkOutInput?.value,
        adults: parseInt(adultsSelect?.value || 2, 10),
        children: parseInt(childrenSelect?.value || 0, 10),
        specialRequests: specialReqsInput?.value.trim() || ''
      };

      try {
        const response = await fetch('/api/bookings/request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (response.ok && result.success) {
          // Show confirmation modal
          showConfirmationModal(result.booking, result.quote, result.whatsappUrl);
          form.reset();
        } else {
          alert(result.error || 'Unable to submit booking request. Please verify dates.');
        }
      } catch (err) {
        console.error('Submission error:', err);
        alert('Network error. Please check your connection or contact concierge directly via WhatsApp.');
      } finally {
        btnSubmit.disabled = false;
        btnSubmit.innerHTML = originalText;
      }
    });
  });

  // Direct WhatsApp Enquiry buttons (inline & drawer forms)
  const whatsAppBtns = document.querySelectorAll('#btnWhatsAppInquiry, .drawer-whatsapp-btn');
  whatsAppBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const scope = btn.closest('form') || document;
      const checkIn = scope.querySelector('#checkInDate, input[name="checkIn"]')?.value || 'Upcoming';
      const checkOut = scope.querySelector('#checkOutDate, input[name="checkOut"]')?.value || 'TBD';
      const guests = scope.querySelector('#adultsCount, select[name="adults"]')?.value || '8';
      const name = scope.querySelector('#guestFullName, input[name="guestName"]')?.value.trim() || 'Guest';

      const msg = encodeURIComponent(
        `Hello The Tiny Living! I am planning a private getaway to your Karjat estate.\n\n` +
        `Guest Name: ${name}\n` +
        `Dates: ${checkIn} to ${checkOut}\n` +
        `Total Guests: ${guests}\n\n` +
        `Please share availability and booking details.`
      );

      window.open(`https://wa.me/919820012345?text=${msg}`, '_blank');
    });
  });

  function showConfirmationModal(booking, quote, whatsappUrl) {
    const modalHtml = `
      <div id="bookingConfirmModal" style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(37,40,36,0.92); backdrop-filter: blur(8px); z-index: 10000; display: flex; align-items: center; justify-content: center; padding: 24px;">
        <div style="background: var(--bg-surface, #FFFFFF); max-width: 600px; width: 100%; border: 1px solid var(--color-charcoal); padding: 48px; position: relative; color: var(--color-charcoal);">
          <span style="font-family: var(--font-sans); font-size: 0.75rem; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; color: var(--color-olive); display: block; margin-bottom: 12px;">Booking Request Received</span>
          <h2 style="font-family: var(--font-hero); font-size: 2.2rem; font-weight: 400; margin-bottom: 16px;">Your Private Escape Awaits</h2>
          <p style="font-size: 0.9375rem; line-height: 1.7; color: var(--text-muted); margin-bottom: 24px;">
            Thank you, <strong>${booking.guestName}</strong>. Your reservation request has been registered in our estate registry.
          </p>

          <div style="background: var(--bg-bone, #EFEBE1); border: 1px solid var(--border-medium); padding: 20px; margin-bottom: 24px; font-size: 0.875rem;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
              <span>Reference Number:</span>
              <strong style="letter-spacing: 0.1em; color: var(--color-forest);">${booking.refId}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
              <span>Stay Duration:</span>
              <span>${booking.checkIn} to ${booking.checkOut} (${booking.nights} Nights)</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
              <span>Party Size:</span>
              <span>${booking.totalGuests} Guests</span>
            </div>
            <div style="display: flex; justify-content: space-between; border-top: 1px solid var(--border-medium); padding-top: 8px; font-weight: 700;">
              <span>Estimated Total:</span>
              <span>₹ ${booking.totalAmount.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <p style="font-size: 0.8125rem; line-height: 1.6; color: var(--text-muted); margin-bottom: 28px;">
            Our estate concierge is reviewing your dates. To expedite your confirmation or discuss custom dining menus, you can connect directly with our manager via WhatsApp.
          </p>

          <div style="display: flex; gap: 16px; flex-wrap: wrap;">
            <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" class="btn-luxury-primary" style="flex: 1; text-align: center;">
              <span>CONTINUE ON WHATSAPP ◆</span>
            </a>
            <button type="button" id="closeConfirmModalBtn" class="btn-luxury-outline" style="padding: 14px 24px;">
              CLOSE
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHtml);
    document.body.style.overflow = 'hidden';

    document.getElementById('closeConfirmModalBtn')?.addEventListener('click', () => {
      const modal = document.getElementById('bookingConfirmModal');
      if (modal) modal.remove();
      document.body.style.overflow = '';
      window.location.reload(); // Refresh to update booked calendar state
    });
  }
});
