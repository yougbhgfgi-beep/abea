document.addEventListener('DOMContentLoaded', () => {
    const abayaForm = document.getElementById('abayaForm');
    const colorQuantityContainer = document.getElementById('colorQuantityContainer');
    const addColorBtn = document.getElementById('addColorBtn');
    const abayaTableBody = document.getElementById('abayaTableBody');
    const abayaModal = document.getElementById('abayaModal');
    const jardModal = document.getElementById('jardModal');
    const jardContent = document.getElementById('jardContent');
    const openModalBtn = document.getElementById('openModalBtn');
    const openJardBtn = document.getElementById('openJardBtn');
    const searchInput = document.getElementById('searchInput');
    const modalTitle = document.getElementById('modalTitle');
    const imagePreview = document.getElementById('imagePreview');
    const cropperModal = document.getElementById('cropperModal');
    const cropperImage = document.getElementById('cropperImage');
    const cropSaveBtn = document.getElementById('cropSaveBtn');
    let cropper = null;

    let abayas = JSON.parse(localStorage.getItem('abayas')) || [];
    let reports = JSON.parse(localStorage.getItem('reports')) || [];
    let salesLog = JSON.parse(localStorage.getItem('salesLog')) || [];
    let currentImagePack = []; // Array to hold multiple base64 images
    let imageQueue = []; // Queue for sequential cropping
    let isEditing = false;
    let editIndex = null;
    let isAdmin = false;
    const ADMIN_PASSWORD = "11543211";

    // Role Selection Logic
    const landingScreen = document.getElementById('landingScreen');
    const mainDashboard = document.getElementById('mainDashboard');
    const selectWorkerBtn = document.getElementById('selectWorkerBtn');
    const switchRoleBtn = document.getElementById('switchRoleBtn');

    // Direct Login from Landing Card
    const landingAdminPass = document.getElementById('landingAdminPass');
    const landingLoginBtn = document.getElementById('landingLoginBtn');

    landingLoginBtn.addEventListener('click', () => {
        if (landingAdminPass.value === ADMIN_PASSWORD) {
            isAdmin = true;
            enterDashboard();
            landingAdminPass.value = "";
        } else {
            alert("كلمة السر خاطئة!");
        }
    });

    selectWorkerBtn.addEventListener('click', () => {
        isAdmin = false;
        enterDashboard();
    });

    switchRoleBtn.addEventListener('click', () => {
        landingScreen.style.display = 'flex';
        mainDashboard.style.display = 'none';
    });

    // --- Cloud Synchronization (Firebase) ---
    const firebaseConfig = {
        apiKey: "AIzaSyAo9F1JK5WnL6tweZyXuPjC158orYj-_yc",
        authDomain: "sherif-9f035.firebaseapp.com",
        databaseURL: "https://sherif-9f035-default-rtdb.firebaseio.com",
        projectId: "sherif-9f035",
        storageBucket: "sherif-9f035.firebasestorage.app",
        messagingSenderId: "291853694218",
        appId: "1:291853694218:web:8b336e79a5fe87d125b6f3"
    };

    if (firebaseConfig.apiKey !== "YOUR_API_KEY") {
        firebase.initializeApp(firebaseConfig);
        const db = firebase.database();
        const abayasRef = db.ref('abayas');

        abayasRef.on('value', (snapshot) => {
            const data = snapshot.val();
            if (data) {
                // Cloud has data, use it
                abayas = data;
                localStorage.setItem('abayas', JSON.stringify(abayas));
                renderTable();
            } else if (isAdmin && abayas.length > 0) {
                // Cloud is empty but manager has local data - Upload it
                console.log("Cloud empty, uploading local backup...");
                saveToLocalStorage();
            } else if (!data) {
                // Both cloud and local are empty or worker view
                abayas = [];
                renderTable();
            }
            document.getElementById('syncStatus').innerHTML = '☁️ حالة المزامنة: <span style="color: #25d366;">متصل ومزامن (Live) ✅</span>';
        }, (error) => {
            console.error('Firebase Error:', error);
            if (error.code === 'PERMISSION_DENIED') {
                document.getElementById('syncStatus').innerHTML = '☁️ حالة المزامنة: <span style="color: #ff4d4d;">عطل في الأذونات (تحتاج لتفعيل Rules) ⚠️</span>';
            } else {
                document.getElementById('syncStatus').innerHTML = '☁️ حالة المزامنة: <span style="color: #ff4d4d;">خطأ في الاتصال ❌</span>';
            }
        });

        window.abayasRef = abayasRef;
    } else {
        abayas = JSON.parse(localStorage.getItem('abayas')) || [];
        renderTable();
    }

    function enterDashboard() {
        landingScreen.style.display = 'none';
        mainDashboard.style.display = 'block';
        checkAdminStatus();
        renderTable();
    }

    // Load initial data
    checkAdminStatus();

    // Admin Event Listeners
    const loginModal = document.getElementById('loginModal');
    const adminPassInput = document.getElementById('adminPass');
    const loginSubmitBtn = document.getElementById('loginSubmitBtn');
    const loginError = document.getElementById('loginError');
    const adminControls = document.getElementById('adminControls');

    loginSubmitBtn.addEventListener('click', () => {
        if (adminPassInput.value === ADMIN_PASSWORD) {
            isAdmin = true;
            enterDashboard();
            closeLoginModal();
        } else {
            loginError.style.display = 'block';
        }
    });

    window.closeLoginModal = () => loginModal.style.display = 'none';

    function checkAdminStatus() {
        const adminElements = document.querySelectorAll('.admin-only');
        const workerElements = document.querySelectorAll('.worker-only');
        const workerCardContainer = document.getElementById('workerCardContainer');
        const tableContainer = document.querySelector('.table-container.admin-only');

        if (isAdmin) {
            adminElements.forEach(el => el.style.setProperty('display', el.tagName === 'TH' ? 'table-cell' : 'flex', 'important'));
            workerElements.forEach(el => el.style.setProperty('display', 'none', 'important'));
            if (tableContainer) tableContainer.style.setProperty('display', 'block', 'important');
            if (workerCardContainer) workerCardContainer.style.setProperty('display', 'none', 'important');
        } else {
            adminElements.forEach(el => el.style.setProperty('display', 'none', 'important'));
            workerElements.forEach(el => el.style.setProperty('display', 'flex', 'important'));
            // Workers on Mobile: Show Cards, hide table
            if (window.innerWidth < 768) {
                if (tableContainer) tableContainer.style.setProperty('display', 'none', 'important');
                if (workerCardContainer) workerCardContainer.style.setProperty('display', 'grid', 'important');
            } else {
                if (tableContainer) tableContainer.style.setProperty('display', 'block', 'important');
                if (workerCardContainer) workerCardContainer.style.setProperty('display', 'none', 'important');
            }
        }
    }

    // Worker Utilities Logic
    const workerCameraBtn = document.getElementById('workerCameraBtn');
    const workerCameraInput = document.getElementById('workerCameraInput');
    const refreshWorkerBtn = document.getElementById('refreshWorkerBtn');
    const cameraPreview = document.getElementById('cameraPreview');
    const workerThumb = document.getElementById('workerThumb');

    const forceSyncBtn = document.getElementById('forceSyncBtn');
    if (forceSyncBtn) {
        forceSyncBtn.addEventListener('click', () => {
            if (abayas.length === 0) {
                alert("لا يوجد بيانات محلياً لإرسالها!");
                return;
            }
            if (confirm("هل تريد رفع الجرد الحالي إلى السحابة؟ (سيظهر عند جميع الموظفين)")) {
                saveToLocalStorage();
                alert("جاري المزامنة... تفقد حالة السحابة في أسفل الصفحة ✅");
            }
        });
    }

    if (refreshWorkerBtn) {
        refreshWorkerBtn.addEventListener('click', () => {
            fetchFromFirebase(); // Sync latest
            renderTable(); // Update cards
            alert("تم تحديث البيانات! ✅");
        });
    }

    if (workerPrintBtn) {
        workerPrintBtn.addEventListener('click', () => {
            window.print();
        });
    }

    // ... (rest of listeners)

    openModalBtn.addEventListener('click', () => {
        isEditing = false;
        abayaForm.reset();
        document.getElementById('visibleToWorkerForm').checked = true; // Default to true
        colorQuantityContainer.innerHTML = "";
        addColorRow(); // Add one default row
        currentImagePack = [];
        renderImageGallery();
        modalTitle.innerText = 'إضافة عباية جديدة';
        abayaModal.style.display = 'block';
    });

    const addAllColorsBtn = document.getElementById('addAllColorsBtn');
    addAllColorsBtn.addEventListener('click', () => {
        addColorRow("كل الألوان", 1);
    });

    // Report Modals Elements
    const workerReportModal = document.getElementById('workerReportModal');
    const managerMessagesModal = document.getElementById('managerMessagesModal');
    const salesLogModal = document.getElementById('salesLogModal');
    const openMessagesBtn = document.getElementById('openMessagesBtn');
    const openSalesLogBtn = document.getElementById('openSalesLogBtn');
    const sendReportBtn = document.getElementById('sendReportBtn');
    const workerNoteInput = document.getElementById('workerNoteInput');
    const messagesContent = document.getElementById('messagesContent');
    const clearAllMessagesBtn = document.getElementById('clearAllMessagesBtn');

    let currentReportingCode = "";
    let selectedReportColor = "";
    let selectedReportSize = "";

    window.openReportModal = (code) => {
        currentReportingCode = code;
        document.getElementById('reportAbayaCodeDisplay').innerText = `عباية كود: ${code}`;
        workerNoteInput.value = "";

        // Populate specific color/size selections
        const item = abayas.find(a => a.code === code);
        const colorContainer = document.getElementById('reportColorTags');
        const sizeContainer = document.getElementById('reportSizeTags');

        colorContainer.innerHTML = item.variations.map(v => `<span class="selectable-tag" onclick="selectTag(this, 'color', '${v.color}')">${v.color}</span>`).join('');
        sizeContainer.innerHTML = item.sizes.map(s => `<span class="selectable-tag" onclick="selectTag(this, 'size', '${s}')">${s}</span>`).join('');

        selectedReportColor = "";
        selectedReportSize = "";

        workerReportModal.style.display = 'block';
    };

    window.selectTag = (el, type, value) => {
        const container = el.parentElement;
        container.querySelectorAll('.selectable-tag').forEach(t => t.classList.remove('selected'));
        el.classList.add('selected');
        if (type === 'color') selectedReportColor = value;
        if (type === 'size') selectedReportSize = value;
    };

    window.closeWorkerReportModal = () => workerReportModal.style.display = 'none';

    sendReportBtn.addEventListener('click', () => {
        const note = workerNoteInput.value.trim();
        if (!note) {
            alert("يرجى كتابة ملحوظة أولاً!");
            return;
        }

        const report = {
            id: Date.now(),
            code: currentReportingCode,
            color: selectedReportColor,
            size: selectedReportSize,
            note: note,
            timestamp: new Date().toLocaleString('ar-EG'),
            status: 'unread'
        };

        reports.unshift(report);
        saveReports();
        alert("تم إرسال الملحوظة للمدير بنجاح! ✅");
        closeWorkerReportModal();
    });

    openMessagesBtn.addEventListener('click', () => {
        renderMessages();
        managerMessagesModal.style.display = 'block';
    });

    openSalesLogBtn.addEventListener('click', () => {
        renderSalesLog();
        salesLogModal.style.display = 'block';
    });

    window.closeMessagesModal = () => managerMessagesModal.style.display = 'none';
    window.closeSalesLogModal = () => salesLogModal.style.display = 'none';

    clearAllMessagesBtn.addEventListener('click', () => {
        if (confirm('هل أنت متأكد من حذف جميع الرسائل؟')) {
            reports = [];
            saveReports();
            renderMessages();
        }
    });

    document.getElementById('clearSalesLogBtn').addEventListener('click', () => {
        if (confirm('هل أنت متأكد من حذف السجل بالكامل؟')) {
            salesLog = [];
            localStorage.setItem('salesLog', JSON.stringify(salesLog));
            renderSalesLog();
        }
    });

    function saveReports() {
        localStorage.setItem('reports', JSON.stringify(reports));
        updateMessageBadge();
        // Sync to Firebase if available
        if (window.reportsRef) {
            window.reportsRef.set(reports);
        }
    }

    function updateMessageBadge() {
        const unreadCount = reports.filter(r => r.status === 'unread').length;
        const badge = document.getElementById('messageBadge');
        if (unreadCount > 0) {
            badge.innerText = unreadCount;
            badge.style.display = 'flex';
        } else {
            badge.style.display = 'none';
        }
    }

    function renderMessages() {
        messagesContent.innerHTML = reports.length === 0 ?
            `<div style="text-align:center; padding: 40px; color: var(--text-gray);">لا يوجد رسائل حالياً</div>` : "";

        reports.forEach((report, index) => {
            const item = document.createElement('div');
            item.className = "message-item fade-in";
            if (report.status === 'unread') item.style.borderColor = 'var(--primary-color)';

            item.innerHTML = `
                <div class="message-header">
                    <div>
                        <span class="message-code">${report.code}</span>
                        ${report.color ? `<span class="tag">${report.color}</span>` : ''}
                        ${report.size ? `<span class="tag">${report.size}</span>` : ''}
                    </div>
                    <span class="message-time">${report.timestamp}</span>
                </div>
                <div class="message-body">${report.note}</div>
                <div class="message-actions">
                    <button class="btn-small" onclick="deleteMessage(${index})" style="background:rgba(255,77,77,0.1); border-color:#ff4d4d; color:#ff4d4d;">حذف 🗑️</button>
                    ${report.status === 'unread' ? `<button class="btn-small" onclick="markAsRead(${index})" style="margin-right:10px;">تمت القراءة ✅</button>` : ''}
                </div>
            `;
            messagesContent.appendChild(item);
        });

        // Mark all as read when opening? No, let user do it manually or mark all
    }

    window.deleteMessage = (index) => {
        reports.splice(index, 1);
        saveReports();
        renderMessages();
    };

    window.markAsRead = (index) => {
        reports[index].status = 'read';
        saveReports();
        renderMessages();
    };

    addColorBtn.addEventListener('click', () => addColorRow());

    openJardBtn.addEventListener('click', () => {
        renderJard();
        jardModal.style.display = 'block';
    });

    abayaForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const code = document.getElementById('code').value;
        const name = document.getElementById('name').value;
        const notes = document.getElementById('notes').value;
        const visibleToWorker = document.getElementById('visibleToWorkerForm').checked;

        const selectedSizes = Array.from(document.querySelectorAll('input[name="sizes"]:checked')).map(cb => cb.value);

        // Collect color/quantity variations
        const colorRows = document.querySelectorAll('.color-row');
        const colorVariations = Array.from(colorRows).map(row => {
            return {
                color: row.querySelector('.color-input').value || "لون غير محدد",
                quantity: parseInt(row.querySelector('.qty-input').value) || 0
            };
        });

        const abayaData = {
            code,
            name: name || "بدون اسم",
            variations: colorVariations,
            sizes: selectedSizes.length > 0 ? selectedSizes : ["مقاس واحد"],
            notes: notes || "",
            images: currentImagePack, // Save as 'images' array
            visibleToWorker: visibleToWorker
        };

        if (isEditing) {
            abayas[editIndex] = abayaData;
        } else {
            abayas.push(abayaData);
        }

        saveToLocalStorage();
        renderTable();
        closeAbayaModal();
    });

    searchInput.addEventListener('input', (e) => {
        renderTable(e.target.value);
    });

    // FUNCTIONS
    function addColorRow(color = "", quantity = 1) {
        const row = document.createElement('div');
        row.className = "color-row";
        row.innerHTML = `
            <input type="text" class="color-input" placeholder="اللون" value="${color}">
            <input type="number" class="qty-input" placeholder="الكمية" value="${quantity}" min="0">
            <button type="button" class="btn-remove" onclick="this.parentElement.remove()">✕</button>
        `;
        colorQuantityContainer.appendChild(row);
    }

    window.renderImageGallery = () => {
        const imageGallery = document.getElementById('imageGallery');
        const imageCountBadge = document.getElementById('imageCountBadge');
        const clearImagesBtn = document.getElementById('clearImagesBtn');
        const placeholder = document.getElementById('imageGalleryPlaceholder');

        imageGallery.innerHTML = "";
        if (placeholder) imageGallery.appendChild(placeholder);

        if (currentImagePack.length > 0) {
            if (placeholder) placeholder.style.display = 'none';
            if (imageCountBadge) {
                imageCountBadge.innerText = `عدد الصور المضافة: ${currentImagePack.length}`;
                imageCountBadge.style.display = 'block';
            }
            if (clearImagesBtn) clearImagesBtn.style.display = 'block';

            currentImagePack.forEach((imgData, index) => {
                const container = document.createElement('div');
                container.className = "img-thumb-container";
                container.innerHTML = `
                        <img src="${imgData}" onclick="viewFullImage('${imgData}')" style="cursor: zoom-in;">
                        <button type="button" class="remove-img-btn" onclick="removeImage(${index})">✕</button>
                    `;
                imageGallery.appendChild(container);
            });
        } else {
            if (placeholder) placeholder.style.display = 'block';
            if (imageCountBadge) imageCountBadge.style.display = 'none';
            if (clearImagesBtn) clearImagesBtn.style.display = 'none';
        }
    };

    window.viewFullImage = (src) => {
        const modal = document.createElement('div');
        modal.style.position = 'fixed';
        modal.style.top = '0';
        modal.style.left = '0';
        modal.style.width = '100%';
        modal.style.height = '100%';
        modal.style.background = 'rgba(0,0,0,0.9)';
        modal.style.display = 'flex';
        modal.style.alignItems = 'center';
        modal.style.justifyContent = 'center';
        modal.style.zIndex = '9999';
        modal.onclick = () => modal.remove();

        const img = document.createElement('img');
        img.src = src;
        img.style.maxWidth = '90%';
        img.style.maxHeight = '90%';
        img.style.borderRadius = '10px';
        img.style.boxShadow = '0 0 30px rgba(0,0,0,0.5)';

        modal.appendChild(img);
        document.body.appendChild(modal);
    };

    window.removeImage = (index) => {
        currentImagePack.splice(index, 1);
        renderImageGallery();
    };

    const clearImagesBtn = document.getElementById('clearImagesBtn');
    if (clearImagesBtn) {
        clearImagesBtn.addEventListener('click', () => {
            if (confirm('هل تريد حذف جميع الصور المضافة لهذه العباية؟')) {
                currentImagePack = [];
                renderImageGallery();
            }
        });
    }

    window.previewImage = (input) => {
        if (input.files && input.files.length > 0) {
            // Add all selected files to the queue
            imageQueue = Array.from(input.files);
            input.value = ""; // Clear input for future selections
            processNextInQueue();
        }
    };

    function processNextInQueue() {
        if (imageQueue.length === 0) return;

        const file = imageQueue[0]; // Get the first image
        const reader = new FileReader();
        reader.onload = (e) => {
            cropperImage.src = e.target.result;
            cropperModal.style.display = 'block';

            if (cropper) cropper.destroy();

            // Delay to ensure image is loaded in modal
            setTimeout(() => {
                cropper = new Cropper(cropperImage, {
                    aspectRatio: NaN,
                    viewMode: 1,
                    dragMode: 'move',
                    autoCropArea: 1,
                    background: false
                });
            }, 100);
        };
        reader.readAsDataURL(file);
    }

    cropSaveBtn.addEventListener('click', () => {
        if (!cropper) return;

        const canvas = cropper.getCroppedCanvas({
            maxWidth: 1024,
            maxHeight: 1024
        });

        const newImageBase64 = canvas.toDataURL('image/jpeg', 0.8);
        currentImagePack.push(newImageBase64);
        renderImageGallery();

        // Remove current image from queue and check for next
        imageQueue.shift();

        if (imageQueue.length > 0) {
            // Re-open cropper for next image without closing modal fully if possible
            // but for simplicity, we destroy and rebuild
            processNextInQueue();
        } else {
            closeCropperModal();
        }
    });

    window.closeCropperModal = () => {
        cropperModal.style.display = 'none';
        imageQueue = []; // Clear queue if modal is closed manually
        if (cropper) {
            cropper.destroy();
            cropper = null;
        }
    };

    function renderTable(filter = "") {
        abayaTableBody.innerHTML = "";
        const workerCardContainer = document.getElementById('workerCardContainer');
        if (workerCardContainer) workerCardContainer.innerHTML = "";

        const filteredAbayas = abayas.filter(item => {
            const matchesSearch = item.code.toLowerCase().includes(filter.toLowerCase()) ||
                item.name.toLowerCase().includes(filter.toLowerCase()) ||
                item.notes.toLowerCase().includes(filter.toLowerCase());

            if (!isAdmin) {
                return matchesSearch && item.visibleToWorker === true;
            }
            return matchesSearch;
        });

        // Global total calculation
        let globalTotal = 0;

        filteredAbayas.forEach(item => {
            item.variations.forEach(v => {
                globalTotal += v.quantity;
            });
        });

        const workerTotalDisplay = document.getElementById('workerTotalDisplay');
        const workerTotalPieces = document.getElementById('workerTotalPieces');

        if (workerTotalPieces) workerTotalPieces.innerText = globalTotal;
        if (workerTotalDisplay && !isAdmin) {
            workerTotalDisplay.style.display = 'block';
        } else if (workerTotalDisplay) {
            workerTotalDisplay.style.display = 'none';
        }

        if (filteredAbayas.length === 0 && !isAdmin) {
            const emptyMsg = document.createElement('div');
            emptyMsg.style.cssText = "grid-column: 1/-1; text-align:center; padding: 50px; color: var(--text-gray);";
            emptyMsg.innerHTML = `
                <div style="font-size: 3rem; margin-bottom: 10px;">👗</div>
                <h3>لا يوجد عبايات متاحة للعرض حالياً</h3>
                <p>تأكد من قيام المدير بتفعيل "رؤية العمال" للموديلات وبأن السحابة متصلة.</p>
            `;
            if (workerCardContainer) workerCardContainer.appendChild(emptyMsg);
        }

        filteredAbayas.forEach((item, index) => {
            // 1. Render Table Row (Admin/Desktop)
            const row = document.createElement('tr');
            row.className = "fade-in";

            const variationsHtml = item.variations.map((v, vIndex) => `
                <div class="color-qty-tag">
                    <span class="c-name">${v.color}</span>
                    <span class="c-qty">${v.quantity}</span>
                    ${isAdmin ? `<button class="btn-sell-small" onclick="sellItem(${index}, ${vIndex})">بيع -1</button>` : ''}
                </div>
            `).join('');

            const sizeTags = item.sizes.map(s => `<span class="tag">${s}</span>`).join('');

            // Handle multiple images for table
            const images = item.images || (item.image ? [item.image] : []);
            let imgHtml = "";
            if (images.length > 0) {
                imgHtml = `<div class="table-img-gallery">` +
                    images.map(img => `<img src="${img}" class="abaya-thumb" onclick="viewFullImage('${img}')" style="cursor: zoom-in;">`).join('') +
                    `</div>`;
            } else {
                imgHtml = `<div class="abaya-thumb" style="background:#222; display:flex; align-items:center; justify-content:center; font-size:10px;">لا يوجد صورة</div>`;
            }

            const visibilityToggle = isAdmin ? `
                <td class="visibility-col">
                    <input type="checkbox" class="checkbox-custom" ${item.visibleToWorker ? 'checked' : ''} onchange="toggleWorkerVisibility(${index}, this.checked)">
                </td>
            ` : '';

            const adminActions = isAdmin ? `
                <td class="action-btns">
                    <button class="btn-edit" onclick="editAbaya(${index})">تعديل</button>
                    <button class="btn-delete" onclick="deleteAbaya(${index})">حذف</button>
                </td>
            ` : `
                <td class="action-btns">
                    <button class="btn-small" onclick="openReportModal('${item.code}')" style="width:100%;">إبلاغ 💬</button>
                </td>
            `;

            row.innerHTML = `
                <td>${imgHtml}</td>
                <td><strong>${item.code}</strong></td>
                <td>${item.name}</td>
                <td>${variationsHtml}</td>
                <td>${sizeTags}</td>
                <td style="max-width:150px; font-size:0.85rem;">${item.notes}</td>
                ${visibilityToggle}
                ${adminActions}
            `;
            abayaTableBody.appendChild(row);

            // 2. Render Card (Worker/Mobile)
            if (workerCardContainer) {
                const totalQty = item.variations.reduce((sum, v) => sum + v.quantity, 0);

                const card = document.createElement('div');
                card.className = "worker-card fade-in";

                const images = item.images || (item.image ? [item.image] : []);
                let cardImgHtml = "";
                if (images.length > 0) {
                    cardImgHtml = `<div class="worker-card-gallery">` +
                        images.map(img => `<img src="${img}" onclick="viewFullImage('${img}')" style="cursor: zoom-in;">`).join('') +
                        `</div>`;
                } else {
                    cardImgHtml = `<div class="worker-card-img" style="background:#222; display:flex; align-items:center; justify-content:center;">لا يوجد صورة</div>`;
                }

                card.innerHTML = `
                    <div class="worker-card-badge">${item.code}</div>
                    ${cardImgHtml}
                    <div class="worker-card-content">
                        <div class="worker-card-title">${item.name}</div>
                        
                        <div class="worker-detail-section">
                            <span class="worker-detail-label">📏 المقاسات المتاحة:</span>
                            <div style="display: flex; flex-wrap: wrap; gap: 5px;">${sizeTags}</div>
                        </div>

                        <div class="worker-detail-section">
                            <span class="worker-detail-label">🎨 الألوان والكميات بالتفصيل:</span>
                            <div style="display: flex; flex-wrap: wrap; gap: 8px;">${variationsHtml}</div>
                        </div>

                        <div class="worker-detail-section" style="background: rgba(201, 168, 106, 0.1); border-radius: 10px; padding: 10px; border: 1px dashed var(--primary-color);">
                            <span class="worker-detail-label" style="color: var(--primary-color); font-weight: bold;">📊 إجمالي الكمية في المخزن:</span>
                            <span style="font-size: 1.5rem; font-weight: 800; color: #fff; display: block; text-align: center;">${totalQty} قطعة</span>
                        </div>

                        ${item.notes ? `
                        <div class="worker-detail-section">
                            <span class="worker-detail-label">📝 ملاحظات المدير:</span>
                            <div class="worker-notes">${item.notes}</div>
                        </div>` : ''}

                        <button class="btn-send-report" onclick="openReportModal('${item.code}')">
                            إرسال ملحوظة للمدير عن هذا الشكل 💬
                        </button>
                    </div>
                `;
                workerCardContainer.appendChild(card);
            }
        });
    }

    window.toggleWorkerVisibility = (index, isVisible) => {
        // Find the actual item in the abayas array
        abayas[index].visibleToWorker = isVisible;
        saveToLocalStorage();

        // Push to Firebase if configured
        if (typeof firebase !== 'undefined' && firebase.database) {
            saveToFirebase();
        }

        const msg = isVisible ? "تم تفعيل الرؤية للعمال ✅" : "تم إخفاء العباية عن العمال ❌";
        alert(msg);
    };

    window.editAbaya = (index) => {
        const item = abayas[index];
        isEditing = true;
        editIndex = index;

        document.getElementById('code').value = item.code;
        document.getElementById('name').value = item.name;
        document.getElementById('notes').value = item.notes;
        document.getElementById('visibleToWorkerForm').checked = item.visibleToWorker || false;

        // Dynamic Rows
        colorQuantityContainer.innerHTML = "";
        item.variations.forEach(v => addColorRow(v.color, v.quantity));

        // Sizes
        document.querySelectorAll('input[name="sizes"]').forEach(cb => {
            cb.checked = item.sizes.includes(cb.value);
        });

        // Images
        currentImagePack = item.images ? [...item.images] : (item.image ? [item.image] : []);
        renderImageGallery();

        modalTitle.innerText = 'تعديل بيانات العباية';
        abayaModal.style.display = 'block';
    };

    window.deleteAbaya = (index) => {
        if (confirm('هل أنت متأكد من حذف هذه العباية؟')) {
            abayas.splice(index, 1);
            saveToLocalStorage();
            renderTable();
        }
    };

    function renderJard() {
        let totalItems = 0;
        let colorStats = {};

        abayas.forEach(item => {
            item.variations.forEach(v => {
                totalItems += v.quantity;
                colorStats[v.color] = (colorStats[v.color] || 0) + v.quantity;
            });
        });

        let colorHtml = Object.entries(colorStats).map(([color, qty]) => `
            <div class="jard-card">
                <h3>${color}</h3>
                <span>${qty}</span>
                <p>قطعة</p>
            </div>
        `).join('');

        jardContent.innerHTML = `
            <div class="jard-card" style="grid-column: 1 / -1; background: var(--primary-color); color: #000;">
                <h3>إجمالي عدد العبايات</h3>
                <span>${totalItems}</span>
                <p>قطعة في المخزن</p>
            </div>
            ${colorHtml}
        `;
    }

    const shareReportBtn = document.getElementById('shareReportBtn');

    shareReportBtn.addEventListener('click', () => {
        if (abayas.length === 0) {
            alert('لا يوجد بيانات للمشاركة');
            return;
        }

        let reportText = "📋 *تقرير جرد عبايات ركن العبايات الفاخرة*\n";
        reportText += "-----------------------------------\n\n";

        abayas.forEach((item, index) => {
            reportText += `🛍️ *عباية كود:* ${item.code}\n`;
            reportText += `🔹 *الاسم:* ${item.name}\n`;

            const variations = item.variations.map(v => `${v.color} (${v.quantity} قطعة)`).join(' - ');
            reportText += `🎨 *الألوان والكميات:* ${variations}\n`;

            const sizes = item.sizes.join(' - ');
            reportText += `📏 *المقاسات:* ${sizes}\n`;

            if (item.notes) reportText += `📝 *ملاحظات:* ${item.notes}\n`;
            reportText += "-------------------\n";
        });

        reportText += `\n*إجمالي القطع المتاحة:* ${abayas.reduce((acc, item) => acc + item.variations.reduce((vAcc, v) => vAcc + v.quantity, 0), 0)} قطعة`;

        navigator.clipboard.writeText(reportText).then(() => {
            alert('تم نسخ التقرير بنجاح! يمكنك الآن لصقه في واتساب.');
        }).catch(err => {
            console.error('Failed to copy: ', err);
            alert('فشل نسخ التقرير. يرجى المحاولة مرة أخرى.');
        });
    });

    // Backup and Restore
    const backupBtn = document.getElementById('backupBtn');
    const restoreBtn = document.getElementById('restoreBtn');
    const restoreInput = document.getElementById('restoreInput');

    backupBtn.addEventListener('click', () => {
        if (abayas.length === 0) {
            alert('لا يوجد بيانات لحفظها');
            return;
        }
        const dataStr = JSON.stringify(abayas, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);

        const exportFileDefaultName = 'abaya_inventory_backup_' + new Date().toISOString().slice(0, 10) + '.json';

        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    });

    restoreBtn.addEventListener('click', () => restoreInput.click());

    restoreInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const importedData = JSON.parse(event.target.result);
                if (Array.isArray(importedData)) {
                    if (confirm('هل أنت متأكد؟ سيتم استبدال البيانات الحالية بالكامل بالنسخة المرفوعة.')) {
                        abayas = importedData;
                        saveToLocalStorage();
                        renderTable();
                        alert('تم استعادة البيانات بنجاح!');
                    }
                } else {
                    alert('الملف غير صالح');
                }
            } catch (err) {
                alert('حدث خطأ أثناء قراءة الملف');
            }
        };
        reader.readAsText(file);
    });

    window.closeAbayaModal = () => abayaModal.style.display = 'none';
    window.closeJardModal = () => jardModal.style.display = 'none';

    function saveToLocalStorage() {
        // 1. Local backup
        try {
            localStorage.setItem('abayas', JSON.stringify(abayas));
            updateLastUpdatedTime();
        } catch (e) {
            console.error('Local storage full');
        }

        // 2. Cloud Sync
        if (window.abayasRef) {
            document.getElementById('syncStatus').innerHTML = '☁️ جاري الرفع للسحابة... ⏳';
            window.abayasRef.set(abayas).then(() => {
                document.getElementById('syncStatus').innerHTML = '☁️ حالة المزامنة: <span style="color: #25d366;">متصل ومزامن (Live) ✅</span>';
                updateLastUpdatedTime();
            }).catch(err => {
                console.error('Cloud Error:', err);
                alert('خطأ في المزامنة السحابية. يرجى مراجعة الإعدادات.');
            });
        }
    }

    function updateLastUpdatedTime() {
        const lastUpdated = document.getElementById('lastUpdated');
        if (lastUpdated) {
            const now = new Date();
            lastUpdated.innerText = `آخر تحديث: ${now.toLocaleTimeString('ar-EG')}`;
        }
    }

    window.onclick = (event) => {
        if (event.target == abayaModal) closeAbayaModal();
        if (event.target == jardModal) closeJardModal();
        if (event.target == workerReportModal) closeWorkerReportModal();
        if (event.target == managerMessagesModal) closeMessagesModal();
        if (event.target == salesLogModal) closeSalesLogModal();
    };

    // Initial Badge Update
    updateMessageBadge();

    // Firebase Sync for Reports (Optional Extension if user has FB setup)
    if (typeof firebase !== 'undefined' && firebase.apps.length > 0) {
        const db = firebase.database();
        const reportsRef = db.ref('reports');
        reportsRef.on('value', (snapshot) => {
            const data = snapshot.val();
            reports = data ? data : [];
            updateMessageBadge();
            if (managerMessagesModal.style.display === 'block') renderMessages();
        });
        window.reportsRef = reportsRef;
    }
});
