// フロントエンドJavaScript

/**
 * AIで人物の遍歴を生成
 * @param {string} personName - 人物名
 * @returns {Promise<Array>}
 */
async function generateTimeline(personName) {
    try {
        const response = await fetch('/api/generate-timeline', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ personName })
        });
        
        if (!response.ok) {
            throw new Error(`HTTPエラー: ${response.status}`);
        }
        
        const data = await response.json();
        return data.events;
    } catch (error) {
        console.error('遍歴生成に失敗しました:', error);
        throw error;
    }
}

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
    const legend = document.getElementById('data-source-legend');
    container.innerHTML = '';

    if (!events || events.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: white; font-size: 1.2rem;">出来事がありません。人物名を入力して遍歴を取得してください。</p>';
        legend.style.display = 'none';
        return;
    }

    // 重複を除外（日付とタイトルの組み合わせで判定）
    const uniqueEvents = [];
    const seen = new Set();
    
    for (const event of events) {
        // 日付とタイトルで重複チェック
        const key = `${event.date}:${event.title}`;
        
        if (!seen.has(key)) {
            seen.add(key);
            uniqueEvents.push(event);
        }
    }

    // データソースが混在している場合のみ凡例を表示
    const hasSources = uniqueEvents.some(e => e.source);
    if (hasSources) {
        legend.style.display = 'flex';
    } else {
        legend.style.display = 'none';
    }

    uniqueEvents.forEach((event, index) => {
        const eventElement = createEventElement(event, index);
        container.appendChild(eventElement);
    });

    // 画像の遅延読み込みを設定
    setupLazyLoading();
}

/**
 * 出来事要素を作成
 * @param {Object} event - 出来事オブジェクト
 * @param {number} index - インデックス
 * @returns {HTMLElement}
 */
function createEventElement(event, index) {
    const eventDiv = document.createElement('div');
    eventDiv.className = 'timeline-event';
    eventDiv.style.animationDelay = `${index * 0.1}s`;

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

    // データソース表示
    if (event.source) {
        const sourceDiv = document.createElement('div');
        sourceDiv.className = 'event-source';
        
        const sourceIndicator = document.createElement('span');
        sourceIndicator.className = `source-indicator ${event.source}`;
        
        const sourceText = document.createElement('span');
        sourceText.textContent = event.source === 'wikipedia' ? 'Wikipedia' : 'サンプルデータ';
        
        sourceDiv.appendChild(sourceIndicator);
        sourceDiv.appendChild(sourceText);
        contentDiv.appendChild(sourceDiv);
    }

    // Wikipedia URLリンク
    if (event.wikipedia_url) {
        const linkDiv = document.createElement('a');
        linkDiv.className = 'wikipedia-link';
        linkDiv.href = event.wikipedia_url;
        linkDiv.target = '_blank';
        linkDiv.textContent = 'Wikipedia記事を見る →';
        contentDiv.appendChild(linkDiv);
    }

    // 画像（データベースから取得した場合のみ）
    if (event.image_path && event.id) {
        const img = document.createElement('img');
        img.className = 'event-image';
        img.dataset.src = event.image_path;
        img.alt = event.title;
        img.addEventListener('click', () => openDetailOrModal(event.id, event.image_path));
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
 * 詳細ページまたはモーダルを開く
 * @param {number} eventId - イベントID
 * @param {string} imagePath - 画像パス
 */
async function openDetailOrModal(eventId, imagePath) {
    try {
        // 詳細データの有無を確認
        const response = await fetch(`/api/events/${eventId}/details`);
        if (!response.ok) {
            throw new Error(`HTTPエラー: ${response.status}`);
        }
        const details = await response.json();
        
        // 詳細データがある場合は詳細ページへ
        if (details && details.length > 0) {
            window.location.href = `/detail.html?id=${eventId}`;
        } else {
            // 詳細データがない場合はモーダルで拡大表示
            openImageModal(imagePath);
        }
    } catch (error) {
        console.error('詳細データの確認に失敗しました:', error);
        // エラー時はモーダルで表示
        openImageModal(imagePath);
    }
}

/**
 * 詳細ページを開く
 * @param {number} eventId - イベントID
 */
function openDetailPage(eventId) {
    window.location.href = `/detail.html?id=${eventId}`;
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
 * 人物画像を表示
 */
async function displayPersonImage() {
    try {
        const response = await fetch('/api/person-image');
        if (!response.ok) {
            throw new Error(`HTTPエラー: ${response.status}`);
        }
        const data = await response.json();
        
        const imageContainer = document.getElementById('person-image-container');
        if (data.imageUrl) {
            imageContainer.innerHTML = `<img src="${data.imageUrl}" alt="人物画像" class="person-image">`;
            imageContainer.style.display = 'block';
        } else {
            imageContainer.style.display = 'none';
        }
    } catch (error) {
        console.error('画像の取得に失敗しました:', error);
        const imageContainer = document.getElementById('person-image-container');
        imageContainer.style.display = 'none';
    }
}

/**
 * アプリケーション初期化
 */
async function init() {
    try {
        setupModalListeners();
        
        // 検索ボタンのイベントリスナー
        const searchBtn = document.getElementById('search-btn');
        const personNameInput = document.getElementById('person-name');
        const loading = document.getElementById('loading');
        const container = document.getElementById('timeline-container');
        
        searchBtn.addEventListener('click', async () => {
            const personName = personNameInput.value.trim();
            
            if (!personName) {
                alert('人物名を入力してください');
                return;
            }
            
            // ローディング表示
            loading.style.display = 'block';
            container.innerHTML = '';
            searchBtn.disabled = true;
            
            try {
                const events = await generateTimeline(personName);
                renderTimeline(events);
                await displayPersonImage(); // 画像を表示
            } catch (error) {
                container.innerHTML = '<p style="text-align: center; color: white; font-size: 1.2rem;">遍歴の取得に失敗しました。もう一度お試しください。</p>';
            } finally {
                loading.style.display = 'none';
                searchBtn.disabled = false;
            }
        });
        
        // Enterキーで検索
        personNameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                searchBtn.click();
            }
        });
        
        // 初期表示：データベースから取得
        const events = await fetchEvents();
        if (events.length > 0) {
            renderTimeline(events);
        } else {
            container.innerHTML = '<p style="text-align: center; color: white; font-size: 1.2rem;">人物名を入力して遍歴を取得してください。</p>';
        }
    } catch (error) {
        const container = document.getElementById('timeline-container');
        container.innerHTML = '<p style="text-align: center; color: white; font-size: 1.2rem;">初期化に失敗しました</p>';
    }
}

// ページ読み込み時に初期化
document.addEventListener('DOMContentLoaded', init);
