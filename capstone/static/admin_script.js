// Lấy các phần tử từ DOM
const userTableBody = document.getElementById('user-table-body');
const addUserBtn = document.getElementById('add-user-btn');
const userModal = document.getElementById('user-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const userForm = document.getElementById('user-form');
const modalTitle = document.getElementById('modal-title');
const passwordGroup = document.getElementById('password-group');
const messageBox = document.getElementById('message-box');
const cancelButton = document.getElementById('cancel-btn');

// 🔔 Hiển thị thông báo
function showMessage(message, type = 'success') {
    messageBox.textContent = message;
    messageBox.className =
        'block mb-4 p-4 rounded-xl text-center text-sm font-semibold transition-all duration-300';
    if (type === 'success') {
        messageBox.classList.add('bg-green-100', 'text-green-800');
    } else {
        messageBox.classList.add('bg-red-100', 'text-red-800');
    }
    messageBox.classList.remove('hidden');
    setTimeout(() => messageBox.classList.add('hidden'), 5000);
}

// 🟢 Mở modal
function openModal(title) {
    modalTitle.textContent = title;
    userModal.classList.remove('hidden'); // Xóa class hidden để modal hiện ra
    userModal.classList.add('flex'); // Thêm class flex để căn giữa nội dung
    passwordGroup.classList.remove('hidden');
    userForm.password.setAttribute('required', 'required');
}

// 🔴 Đóng modal
function closeModal() {
    userModal.classList.add('hidden'); // Thêm class hidden để modal ẩn đi
    userModal.classList.remove('flex'); // Xóa class flex
    userForm.reset();
    if (userForm.user_id) {
        userForm.user_id.value = '';
    }
    passwordGroup.classList.remove('hidden');
    userForm.password.setAttribute('required', 'required');
}

// Nút "Thêm người dùng mới"
addUserBtn.addEventListener('click', () => {
    openModal('Thêm người dùng mới');
});

// Nút "Hủy"
cancelButton.addEventListener('click', closeModal);
// closeModalBtn.addEventListener('click', closeModal); // Dòng này đã được xóa vì đã thêm onclick trong HTML

// 📝 Submit form thêm/sửa người dùng
userForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(userForm);
    const data = {
        fullname: formData.get('fullname'),
        email: formData.get('email'),
        role: formData.get('role')
    };

    const userId = formData.get('user_id');
    const method = userId ? 'PUT' : 'POST';
    const url = userId ? `/api/users/${userId}` : '/api/users';

    if (!userId) {
        data.password = formData.get('password');
    }

    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (response.ok && result.success) {
            showMessage(result.message, 'success');
            closeModal();
            loadUsers();
        } else {
            showMessage(result.message || 'Không thể lưu người dùng.', 'error');
        }
    } catch (error) {
        showMessage('Đã xảy ra lỗi khi lưu người dùng.', 'error');
        console.error('Lỗi:', error);
    }
});

// 📥 Load danh sách người dùng
async function loadUsers() {
    try {
        const response = await fetch('/api/users');
        const users = await response.json();

        if (response.ok) {
            userTableBody.innerHTML = '';
            users.forEach((user) => {
                const row = `
                    <tr class="hover:bg-gray-50 transition duration-200">
                        <td class="px-5 py-3 border-b border-gray-200 text-sm">${user.id}</td>
                        <td class="px-5 py-3 border-b border-gray-200 text-sm">${user.fullname}</td>
                        <td class="px-5 py-3 border-b border-gray-200 text-sm">${user.email}</td>
                        <td class="px-5 py-3 border-b border-gray-200 text-sm">${user.role}</td>
                        <td class="px-5 py-3 border-b border-gray-200 text-sm text-right space-x-2">
                            <button onclick="editUser('${user.id}')" class="btn-edit text-white font-bold py-1 px-3 rounded-xl">Sửa</button>
                            <button onclick="deleteUser('${user.id}')" class="btn-delete text-white font-bold py-1 px-3 rounded-xl">Xóa</button>
                        </td>
                    </tr>
                `;
                userTableBody.innerHTML += row;
            });
        } else {
            showMessage(users.message, 'error');
        }
    } catch (error) {
        showMessage('Không thể tải danh sách người dùng.', 'error');
        console.error('Lỗi:', error);
    }
}

// 📝 Sửa người dùng
async function editUser(userId) {
    try {
        const response = await fetch(`/api/users/${userId}`);
        const user = await response.json();
        if (response.ok) {
            userForm.user_id.value = user.id;
            userForm.fullname.value = user.fullname;
            userForm.email.value = user.email;
            userForm.role.value = user.role;
            
            openModal('Cập nhật người dùng');
            
            passwordGroup.classList.add('hidden');
            userForm.password.removeAttribute('required');
        } else {
            showMessage(user.message, 'error');
        }
    } catch (error) {
        showMessage('Đã xảy ra lỗi khi tải thông tin người dùng.', 'error');
        console.error('Lỗi:', error);
    }
}

// ❌ Xóa người dùng
async function deleteUser(userId) {
    try {
        const response = await fetch(`/api/users/${userId}`, {
            method: 'DELETE'
        });
        const result = await response.json();

        if (result.success) {
            showMessage('Xóa người dùng thành công!', 'success');
            loadUsers();
        } else {
            showMessage(result.message || 'Không thể xóa người dùng.', 'error');
        }
    } catch (error) {
        showMessage('Đã xảy ra lỗi khi xóa người dùng.', 'error');
        console.error('Lỗi:', error);
    }
}

// 🔄 Tải danh sách khi trang load
document.addEventListener('DOMContentLoaded', loadUsers);