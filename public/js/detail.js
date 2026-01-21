// 詳細ページJavaScript

let eventData = null;
let detailsData = [];
let currentPageIndex = 0;

/**
 * URLパラメータからイベントIDを取得
 * @returns {number|null}
 */
function getEventIdFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    return id ? parseInt(id, 10) : null;
}

/**
 * イベント情報を取得
 * @param {number} eventId
 * @returns {Promise<Object>}
 */
async function fetchEvent(eventId) {
    try {
        const response = await fetch(`/api/events/${eventId}`);
        if (!response.ok) {
            throw new Error(`HTTPエラー: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error('イベント情報の取得に失敗しました:', error);
        throw error;
    }
}

/**
 * イベント詳細を取得
 * @param {number} eventId
 * @returns {Promise<Array>}
 */
async function fetchEventDetails(eventId) {
    try {
        const response = await fetch(`/api/events/${eventId}/details`);
        if (!response.ok) {
            throw new Error(`HTTPエラー: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error('詳細情報の取得に失敗しました:', error);
        throw error;
    }
}

/**
 * ページを表示
 * @param {number} pageIndex - 0から始まるページインデックス（2ページ単位）
 */
function displayPages(pageIndex) {
    const leftPage = document.getElementById('left-page');
    const rightPage = document.getElementById('right-page');
    
    // 左ページ（偶数インデックス）
    const leftIndex = pageIndex * 2;
    if (leftIndex < detailsData.length) {
        renderPage(leftPage, detailsData[leftIndex]);
    } else {
        renderEmptyPage(leftPage);
    }
    
    // 右ページ（奇数インデックス）
    const rightIndex = pageIndex * 2 + 1;
    if (rightIndex < detailsData.length) {
        renderPage(rightPage, detailsData[rightIndex]);
    } else {
        renderEmptyPage(rightPage);
    }
    
    updateNavigation();
    updatePageIndicator();
}

/**
 * ページをレンダリング
 * @param {HTMLElement} pageElement
 * @param {Object} detail
 */
function renderPage(pageElement, detail) {
    pageElement.className = 'page';
    
    const img = document.createElement('img');
    img.src = detail.image_path;
    img.alt = detail.description || '画像';
    img.style.maxWidth = '100%';
    img.style.maxHeight = '400px';
    img.style.objectFit = 'contain';
    img.style.borderRadius = '8px';
    img.style.boxShadow = '0 4px 15px rgba(0,0,0,0.2)';
    img.style.marginBottom = '1.5rem';
    
    img.addEventListener('error', function() {
        handleImageError(this);
    });
    
    const desc = document.createElement('div');
    desc.className = 'page-description';
    desc.textContent = detail.description || '';
    
    pageElement.innerHTML = '';
    pageElement.appendChild(img);
    pageElement.appendChild(desc);
}

/**
 * 空ページをレンダリング
 * @param {HTMLElement} pageElement
 */
function renderEmptyPage(pageElement) {
    pageElement.className = 'page empty';
    pageElement.innerHTML = '<p>ページなし</p>';
}

/**
 * ナビゲーションボタンの状態を更新
 */
function updateNavigation() {
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    
    prevBtn.disabled = currentPageIndex === 0;
    
    const maxPageIndex = Math.ceil(detailsData.length / 2) - 1;
    nextBtn.disabled = currentPageIndex >= maxPageIndex;
}

/**
 * ページインジケーターを更新
 */
function updatePageIndicator() {
    const indicator = document.getElementById('page-indicator');
    const totalPages = Math.ceil(detailsData.length / 2);
    
    if (detailsData.length === 0) {
        indicator.textContent = '詳細画像がありません';
    } else {
        indicator.textContent = `${currentPageIndex + 1} / ${totalPages}`;
    }
}

/**
 * 前のページへ
 */
function previousPage() {
    if (currentPageIndex > 0) {
        currentPageIndex--;
        addPageTurnAnimation('left');
        setTimeout(() => displayPages(currentPageIndex), 300);
    }
}

/**
 * 次のページへ
 */
function nextPage() {
    const maxPageIndex = Math.ceil(detailsData.length / 2) - 1;
    if (currentPageIndex < maxPageIndex) {
        currentPageIndex++;
        addPageTurnAnimation('right');
        setTimeout(() => displayPages(currentPageIndex), 300);
    }
}

/**
 * ページめくりアニメーションを追加
 * @param {string} direction - 'left' or 'right'
 */
function addPageTurnAnimation(direction) {
    const wrapper = document.querySelector('.page-wrapper');
    const animationClass = direction === 'left' ? 'page-turn-left' : 'page-turn-right';
    
    wrapper.classList.add(animationClass);
    setTimeout(() => {
        wrapper.classList.remove(animationClass);
    }, 600);
}

/**
 * 画像読み込みエラーハンドリング
 * @param {HTMLImageElement} img
 */
function handleImageError(img) {
    // 既にエラー処理済みの場合は何もしない
    if (img.dataset.errorHandled) {
        return;
    }
    
    img.dataset.errorHandled = 'true';
    img.style.display = 'none';
    
    const errorMsg = document.createElement('p');
    errorMsg.style.color = '#999';
    errorMsg.textContent = '画像を読み込めませんでした';
    img.parentElement.appendChild(errorMsg);
}

/**
 * キーボードナビゲーション
 */
function setupKeyboardNavigation() {
    document.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowLeft') {
            previousPage();
        } else if (event.key === 'ArrowRight') {
            nextPage();
        }
    });
}

/**
 * イベントリスナーを設定
 */
function setupEventListeners() {
    document.getElementById('prev-btn').addEventListener('click', previousPage);
    document.getElementById('next-btn').addEventListener('click', nextPage);
    setupKeyboardNavigation();
}

/**
 * アプリケーション初期化
 */
async function init() {
    const eventId = getEventIdFromUrl();
    
    if (!eventId) {
        alert('イベントIDが指定されていません');
        window.location.href = '/';
        return;
    }
    
    try {
        // イベント情報と詳細を取得
        eventData = await fetchEvent(eventId);
        detailsData = await fetchEventDetails(eventId);
        
        // タイトルを設定
        document.getElementById('event-title').textContent = eventData.title;
        document.title = `${eventData.title} - 個人遍歴年表`;
        
        // 初期ページを表示
        displayPages(currentPageIndex);
        
        // イベントリスナーを設定
        setupEventListeners();
        
    } catch (error) {
        alert('データの読み込みに失敗しました');
        console.error(error);
    }
}

// ページ読み込み時に初期化
document.addEventListener('DOMContentLoaded', init);
