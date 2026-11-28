let currentPlaylist = [...archiveData]; // Active list of images in grid & carousel
let currentIndex = 0;
let activeTag = null;

// DOM Elements
const tagBrowser = document.getElementById('tag-browser');
const galleryGrid = document.getElementById('gallery-grid');
const viewerOverlay = document.getElementById('viewer-overlay');
const viewerImage = document.getElementById('viewer-image');
const viewerTitle = document.getElementById('viewer-title');
const viewerTags = document.getElementById('viewer-tags');
const downloadLink = document.getElementById('download-link');
const activeFilterBar = document.getElementById('active-filter-bar');
const currentTagLabel = document.getElementById('current-tag-label');

// Helper: Combine all tag categories into one flat array
function getAllTags(item) {
  return [
    ...(item.tags.people || []),
    ...(item.tags.places || []),
    ...(item.tags.activities || [])
  ];
}

// Helper: Collect unique sorted tags for a specific category
function getUniqueCategoryTags(category) {
  const set = new Set();
  archiveData.forEach(item => {
    (item.tags?.[category] || []).forEach(tag => set.add(tag));
  });
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

// 0. Render Subtle Homepage Tag Browser
function renderTagBrowser() {
  tagBrowser.innerHTML = '';

  const categories = [
    { key: 'people', label: 'People' },
    { key: 'places', label: 'Places' },
    { key: 'activities', label: 'Activities' }
  ];

  categories.forEach(({ key, label }) => {
    const tags = getUniqueCategoryTags(key);
    if (tags.length === 0) return;

    const row = document.createElement('div');
    row.className = 'tag-group';

    const heading = document.createElement('span');
    heading.className = 'tag-group-label';
    heading.textContent = label;
    row.appendChild(heading);

    tags.forEach(tag => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tag-pill' + (activeTag === tag ? ' active' : '');
      btn.textContent = tag;
      btn.addEventListener('click', () => {
        if (activeTag === tag) {
          resetHome();
        } else {
          filterByTag(tag, { openViewerImmediately: false });
        }
      });
      row.appendChild(btn);
    });

    tagBrowser.appendChild(row);
  });
}

// 1. Render the Thumbnail Grid
function renderGrid(items) {
  galleryGrid.innerHTML = '';
  items.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = 'thumb-card';
    card.innerHTML = `
      <img src="${item.thumb}" alt="${item.title}" loading="lazy">
      <div class="thumb-caption">
        <span>${item.title}</span>
        <span>${item.date || ''}</span>
      </div>
    `;
    card.addEventListener('click', () => openViewer(index));
    galleryGrid.appendChild(card);
  });
}

// 2. Open Fullscreen Viewer at a specific index
function openViewer(index) {
  currentIndex = index;
  updateViewerContent();
  viewerOverlay.classList.remove('hidden');
}

function closeViewer() {
  viewerOverlay.classList.add('hidden');
}

// 3. Update the image, tags, and download link in the carousel
function updateViewerContent() {
  const item = currentPlaylist[currentIndex];
  viewerImage.src = item.web;
  viewerTitle.textContent = `${item.title} ${item.date ? `(${item.date})` : ''} — ${currentIndex + 1} of ${currentPlaylist.length}`;
  downloadLink.href = item.full;

  viewerTags.innerHTML = '';
  const allTags = getAllTags(item);

  allTags.forEach(tag => {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'tag-pill' + (activeTag === tag ? ' active' : '');
    pill.textContent = tag;
    pill.addEventListener('click', () => filterByTag(tag, { openViewerImmediately: true }));
    viewerTags.appendChild(pill);
  });
}

// 4. Filter by Tag & Update Grid / Carousel
function filterByTag(tag, { openViewerImmediately = false } = {}) {
  activeTag = tag;
  currentPlaylist = archiveData.filter(item => getAllTags(item).includes(tag));
  currentIndex = 0;

  currentTagLabel.textContent = tag;
  activeFilterBar.classList.remove('hidden');
  renderTagBrowser();
  renderGrid(currentPlaylist);

  if (openViewerImmediately && currentPlaylist.length > 0) {
    updateViewerContent();
  }
}

// 5. Reset back to full homepage gallery
function resetHome() {
  activeTag = null;
  currentPlaylist = [...archiveData];
  activeFilterBar.classList.add('hidden');
  closeViewer();
  renderTagBrowser();
  renderGrid(currentPlaylist);
}

// Carousel Navigation (Wraps around at ends)
function showNext() {
  currentIndex = (currentIndex + 1) % currentPlaylist.length;
  updateViewerContent();
}

function showPrev() {
  currentIndex = (currentIndex - 1 + currentPlaylist.length) % currentPlaylist.length;
  updateViewerContent();
}

// Event Listeners
document.getElementById('nav-right').addEventListener('click', showNext);
document.getElementById('nav-left').addEventListener('click', showPrev);
document.getElementById('close-viewer').addEventListener('click', closeViewer);
document.getElementById('home-btn').addEventListener('click', resetHome);
document.getElementById('clear-filter-btn').addEventListener('click', resetHome);

// Keyboard support (Left/Right arrows & Escape)
document.addEventListener('keydown', (e) => {
  if (viewerOverlay.classList.contains('hidden')) return;
  if (e.key === 'ArrowRight') showNext();
  if (e.key === 'ArrowLeft') showPrev();
  if (e.key === 'Escape') closeViewer();
});

// Initialize Homepage
renderTagBrowser();
renderGrid(currentPlaylist);
