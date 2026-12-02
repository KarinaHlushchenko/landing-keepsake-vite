// Форма підписки: показуємо повідомлення про успіх (без реальної відправки)
const form = document.getElementById('subscribe');

if (form) {
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        form.classList.add('was-submitted');

        if (form.checkValidity()) {
            form.querySelector('.subscribe__fields').hidden = true;
            document.getElementById('success').hidden = false;
        }
    });
}