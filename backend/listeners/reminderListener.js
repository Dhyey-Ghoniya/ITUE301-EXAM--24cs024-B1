const appointmentEvents = require('../events/appointmentEvents');

let isRegistered = false;

const registerReminderListener = () => {
  if (isRegistered) return;
  isRegistered = true;

  appointmentEvents.on('appointment-booked', (payload) => {
    try {
      const { appointmentNo, doctorName, date, timeSlot } = payload || {};
      const startTime = new Date().toISOString();
      console.log(
        `[REMINDER] start [${startTime}] - Preparing SMS for ${appointmentNo} (${doctorName}, ${date} at ${timeSlot})`
      );

      setTimeout(() => {
        try {
          const doneTime = new Date().toISOString();
          console.log(
            `[REMINDER] done [${doneTime}] - SMS reminder sent for ${appointmentNo} (${doctorName}, ${date} at ${timeSlot})`
          );
        } catch (err) {
          console.error('[REMINDER] error in async reminder:', err.message);
        }
      }, 2000);
    } catch (err) {
      console.error('[REMINDER] listener error:', err.message);
    }
  });
};

module.exports = registerReminderListener;
