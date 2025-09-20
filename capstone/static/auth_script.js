// Lấy các phần tử từ DOM
const loginTab = document.getElementById('login-tab');
const registerTab = document.getElementById('register-tab');
const loginFormContainer = document.getElementById('login-form-container');
const registerFormContainer = document.getElementById('register-form-container');
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const messageBox = document.getElementById('message-box');

// 🔔 Hiển thị thông báo
function showMessage(message, type = 'success') {
    messageBox.textContent = message;
    messageBox.className = 'block mb-4 p-4 rounded-xl text-center text-sm font-semibold transition-all duration-300';
    if (type === 'success') {
        messageBox.classList.add('bg-green-100', 'text-green-800');
    } else {
        messageBox.classList.add('bg-red-100', 'text-red-800');
    }
    messageBox.classList.remove('hidden');
}

// Chuyển đổi giữa tab Đăng nhập và Đăng ký
loginTab.addEventListener('click', () => {
    loginTab.classList.add('bg-gray-200', 'text-gray-700');
    loginTab.classList.remove('text-gray-500');
    registerTab.classList.remove('bg-gray-200', 'text-gray-700');
    registerTab.classList.add('text-gray-500');
    loginFormContainer.classList.remove('hidden');
    registerFormContainer.classList.add('hidden');
    messageBox.classList.add('hidden');
});

registerTab.addEventListener('click', () => {
    registerTab.classList.add('bg-gray-200', 'text-gray-700');
    registerTab.classList.remove('text-gray-500');
    loginTab.classList.remove('bg-gray-200', 'text-gray-700');
    loginTab.classList.add('text-gray-500');
    registerFormContainer.classList.remove('hidden');
    loginFormContainer.classList.add('hidden');
    messageBox.classList.add('hidden');
});

// Xử lý form đăng nhập
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch('/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        const data = await response.json();
        if (data.success) {
            window.location.href = data.redirect_url;
        } else {
            showMessage(data.message, 'error');
        }
    } catch (error) {
        showMessage('Đã xảy ra lỗi khi đăng nhập.', 'error');
        console.error('Lỗi:', error);
    }
});

// Xử lý form đăng ký
registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fullname = document.getElementById('register-fullname').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const confirm = document.getElementById('register-confirm-password').value;

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>]).{8,}$/;
    
    if (!passwordRegex.test(password)) {
        showMessage('Mật khẩu không đủ mạnh. Vui lòng kiểm tra các yêu cầu.', 'error');
        return;
    }

    try {
        const response = await fetch('/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ fullname, email, password, confirm })
        });
        const data = await response.json();
        if (data.success) {
            showMessage(data.message, 'success');
            // Chuyển về tab Đăng nhập sau khi đăng ký thành công
            loginTab.click();
        } else {
            showMessage(data.message, 'error');
        }
    } catch (error) {
        showMessage('Đã xảy ra lỗi khi đăng ký.', 'error');
        console.error('Lỗi:', error);
    }
});

// Kiểm tra độ mạnh mật khẩu và cập nhật giao diện
const passwordInput = document.getElementById('register-password');
const passwordFeedback = document.getElementById('password-feedback');
const registerBtn = document.getElementById('register-btn');

function checkPasswordStrength() {
    const password = passwordInput.value;

    if (password.length === 0) {
        passwordFeedback.textContent = '';
        registerBtn.disabled = true;
        registerBtn.classList.remove('bg-blue-600', 'hover:bg-blue-700');
        registerBtn.classList.add('bg-gray-400');
        return;
    }

    const isLengthValid = password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]./g.test(password);

    const isPasswordValid = isLengthValid && hasUppercase && hasLowercase && hasNumber && hasSpecialChar;

    if (isPasswordValid) {
        passwordFeedback.textContent = 'Mật khẩu mạnh 💪';
        passwordFeedback.style.color = '#16a34a'; // Màu xanh lá cây
        registerBtn.disabled = false;
        registerBtn.classList.remove('bg-gray-400');
        registerBtn.classList.add('bg-blue-600', 'hover:bg-blue-700');
    } else {
        const feedbackParts = [];
        if (!isLengthValid) {
            feedbackParts.push('8 ký tự');
        }
        if (!hasUppercase) {
            feedbackParts.push('chữ hoa');
        }
        if (!hasLowercase) {
            feedbackParts.push('chữ thường');
        }
        if (!hasNumber) {
            feedbackParts.push('chữ số');
        }
        if (!hasSpecialChar) {
            feedbackParts.push('ký tự đặc biệt');
        }

        passwordFeedback.textContent = 'Mật khẩu cần: ' + feedbackParts.join(', ');
        passwordFeedback.style.color = '#ef4444'; // Màu đỏ
        registerBtn.disabled = true;
        registerBtn.classList.remove('bg-blue-600', 'hover:bg-blue-700');
        registerBtn.classList.add('bg-gray-400');
    }
}

// Lắng nghe sự kiện "input" trên trường mật khẩu
passwordInput.addEventListener('input', checkPasswordStrength);

// Thêm dòng này để xử lý nút đăng ký khi tải trang lần đầu
checkPasswordStrength();