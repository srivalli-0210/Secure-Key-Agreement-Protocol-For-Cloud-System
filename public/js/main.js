// Main Client-Side JavaScript
document.addEventListener('DOMContentLoaded', () => {
  // OTP input field autofocus shifting
  const otpInputs = document.querySelectorAll('.otp-box');
  if (otpInputs.length > 0) {
    otpInputs.forEach((input, index) => {
      input.addEventListener('input', (e) => {
        // Enforce 1 digit
        if (e.target.value.length > 1) {
          e.target.value = e.target.value.slice(0, 1);
        }
        
        // Auto focus next
        if (e.target.value.length === 1 && index < otpInputs.length - 1) {
          otpInputs[index + 1].focus();
        }
        
        // Update hidden input
        updateHiddenOtp();
      });

      input.addEventListener('keydown', (e) => {
        // Focus previous on backspace
        if (e.key === 'Backspace' && !e.target.value && index > 0) {
          otpInputs[index - 1].focus();
        }
      });
    });

    function updateHiddenOtp() {
      const hiddenInput = document.getElementById('hidden-otp');
      if (hiddenInput) {
        const otpValue = Array.from(otpInputs).map(i => i.value).join('');
        hiddenInput.value = otpValue;
      }
    }
  }

  // Auto-dismiss alerts after 5 seconds
  const alerts = document.querySelectorAll('.alert');
  alerts.forEach(alert => {
    setTimeout(() => {
      alert.style.opacity = '0';
      alert.style.transform = 'translateY(-10px)';
      alert.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
      setTimeout(() => alert.remove(), 500);
    }, 5000);
  });
});
