let currentPlaylist = [...archiveData]; // The active list of images in the carousel
let currentIndex = 0;

// DOM Elements
const galleryGrid = document.getElementById('gallery-grid');
const viewerOverlay = document.getElementById('viewer-overlay');
const viewerImage = document.getElementById('viewer-image');
const viewerTitle = document.getElementById('viewer-title');
const viewerTags = document.getElementById('viewer-tags');
const downloadLink = document.getElementById('download-link');
const activeFilterBar = document.getElementById('active-filter-bar');
const currentTagLabel = document.getElementById('current-tag-label');

// Helper: Combine all tag categories into one flat array for easy searching
function getAllTags(item) {
  return [
    ...(item.tags.people || []),
    ...(item.tags.places || []),
    ...(item.tags.activities || [])
  ];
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

  // Render clickable tags below the image
  viewerTags.innerHTML = '';
  const allTags = getAllTags(item);
  
  allTags.forEach(tag => {
    const pill = document.createElement('button');
    pill.className = 'tag-pill';
    pill.textContent = tag;
    pill.addEventListener('click', () => filterByTag(tag));
    viewerTags.appendChild(pill);
  });
}

// 4. Filter by Tag & Load matching set into Carousel
function filterByTag(tag) {
  currentPlaylist = archiveData.filter(item => getAllTags(item).includes(tag));
  currentIndex = 0;

  // Update header indicator & underlying grid
  currentTagLabel.textContent = tag;
  activeFilterBar.classList.remove('hidden');
  renderGrid(currentPlaylist);

  // Immediately show the first image of the tagged set in the carousel
  updateViewerContent();
}

// 5. Reset back to full homepage gallery
function resetHome() {
  currentPlaylist = [...archiveData];
  activeFilterBar.classList.add('hidden');
  closeViewer();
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
renderGrid(currentPlaylist);
