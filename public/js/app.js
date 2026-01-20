// フロントエンドJavaScript

/**
 * APIから出来事を取得
 * @returns {Promise<Array>}
 */
async function fetchEvents() {
    try {
        const response = await fetch('/api/events');
        if (!response.ok) {
            throw new Error(`HTTPエラー: ${response.status}`);
        }
        const events = await response.json();
        return events;
    } catch (error) {
        console.error('出来事の取得に失敗しました:', error);
        throw error;
    }
}

/**
 * タイムラインをレンダリング
 * @param {Array} events - 出来事の配列
 */
function renderTimeline(events) {
    const container = document.getElementById('timeline-container');
    container.innerHTML = '';

    if (!events || events.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #999;">出来事がありません</p>';
        return;
    }

    events.forEach(event => {
        const eventElement = createEventElement(event);
        container.appendChild(eventElement);
    });

    // 画像の遅延読み込みを設定
    setupLazyLoading();
}

/**
 * 出来事要素を作成
 * @param {Object} event - 出来事オブジェクト
 * @returns {HTMLElement}
 */
function createEventElement(event) {
    const eventDiv = document.createElement('div');
    eventDiv.className = 'timeline-event';

    // ドット
    const dotDiv = document.createElement('div');
    dotDiv.className = 'timeline-dot';

    // コンテンツ
    const contentDiv = document.createElement('div');
    contentDiv.className = 'event-content';

    // 日付
    const dateDiv = document.createElement('div');
    dateDiv.className = 'event-date';
    dateDiv.textContent = formatDate(event.date);

    // タイトル
    const titleDiv = document.createElement('div');
    titleDiv.className = 'event-title';
    titleDiv.textContent = event.title;

    // 説明
    const descDiv = document.createElement('div');
    descDiv.className = 'event-description';
    descDiv.textContent = event.description || '';

    contentDiv.appendChild(dateDiv);
    contentDiv.appendChild(titleDiv);
    contentDiv.appendChild(descDiv);

    // カテゴリ
    if (event.category) {
        const categorySpan = document.createElement('span');
        categorySpan.className = 'event-category';
        categorySpan.textContent = event.category;
        contentDiv.appendChild(categorySpan);
    }

    // 画像
    if (event.image_path) {
        const img = document.createElement('img');
        img.className = 'event-image';
        img.dataset.src = event.image_path; // 遅延読み込み用
        img.alt = event.title;
        img.addEventListener('click', () => openImageModal(event.image_path));
        img.addEventListener('error', handleImageError);
        contentDiv.appendChild(img);
    }

    eventDiv.appendChild(contentDiv);
    eventDiv.appendChild(dotDiv);

    return eventDiv;
}

/**
 * 日付をフォーマット（YYYY-MM → YYYY年MM月）
 * @param {string} dateStr - 日付文字列
 * @returns {string}
 */
function formatDate(dateStr) {
    if (!dateStr) return '';
    const [year, month] = dateStr.split('-');
    return `${year}年${month}月`;
}

/**
 * 画像モーダルを開く
 * @param {string} imagePath - 画像パス
 */
function openImageModal(imagePath) {
    const modal = document.getElementById('image-modal');
    const modalImg = document.getElementById('modal-image');
    
    modal.style.display = 'block';
    modalImg.src = imagePath;
}

/**
 * 画像モーダルを閉じる
 */
function closeImageModal() {
    const modal = document.getElementById('image-modal');
    modal.style.display = 'none';
}

/**
 * 画像読み込みエラーハンドリング
 * @param {Event} event
 */
function handleImageError(event) {
    console.warn('画像の読み込みに失敗しました:', event.target.dataset.src || event.target.src);
    event.target.style.display = 'none';
}

/**
 * 画像の遅延読み込みを設定
 */
function setupLazyLoading() {
    const images = document.querySelectorAll('img[data-src]');
    
    if ('IntersectionObserver' in window) {
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.src = img.dataset.src;
                    img.removeAttribute('data-src');
                    observer.unobserve(img);
                }
            });
        });

        images.forEach(img => imageObserver.observe(img));
    } else {
        // IntersectionObserverが使えない場合は即座に読み込む
        images.forEach(img => {
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
        });
    }
}

/**
 * モーダルイベントリスナーを設定
 */
function setupModalListeners() {
    const modal = document.getElementById('image-modal');
    const closeBtn = document.querySelector('.close');

    // 閉じるボタン
    closeBtn.addEventListener('click', closeImageModal);

    // モーダル背景クリックで閉じる
    modal.addEventListener('click', (event) => {
        if (event.target === modal) {
            closeImageModal();
        }
    });

    // ESCキーで閉じる
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && modal.style.display === 'block') {
            closeImageModal();
        }
    });
}

/**
 * アプリケーション初期化
 */
async function init() {
    try {
        setupModalListeners();
        const events = await fetchEvents();
        renderTimeline(events);
    } catch (error) {
        const container = document.getElementById('timeline-container');
        container.innerHTML = '<p style="text-align: center; color: #e74c3c;">データの読み込みに失敗しました</p>';
    }
}

// ページ読み込み時に初期化
document.addEventListener('DOMContentLoaded', init);
