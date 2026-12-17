let currentPlaylist = [...archiveData]; // Active list of images in grid & carousel
let currentIndex = 0;
const activeTags = new Set(); // Multi-tag selection (AND logic across selected tags)
let isBrowserOpen = false;

// DOM Elements
const toggleBrowserBtn = document.getElementById('toggle-browser-btn');
const tagBrowser = document.getElementById('tag-browser');
const galleryGrid = document.getElementById('gallery-grid');
const viewerOverlay = document.getElementById('viewer-overlay');
const viewerImage = document.getElementById('viewer-image');
const viewerTitle = document.getElementById('viewer-title');
const viewerTags = document.getElementById('viewer-tags');
const downloadLink = document.getElementById('download-link');
const activeFilterBar = document.getElementById('active-filter-bar');
const activeFilterTags = document.getElementById('active-filter-tags');

// Helper: Combine all tag categories into one flat array
function getAllTags(item) {
  return [
    ...(item.tags?.people || []),
    ...(item.tags?.places || []),
    ...(item.tags?.activities || [])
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

// Open or close the header tag drawer with smooth height + top-left outward/downward motion
function setBrowserOpen(open) {
  isBrowserOpen = open;
  toggleBrowserBtn.setAttribute('aria-expanded', String(open));

  if (open) {
    tagBrowser.hidden = false;
    tagBrowser.style.maxHeight = '0px';

    requestAnimationFrame(() => {
      if (!isBrowserOpen) return;
      const targetHeight = tagBrowser.scrollHeight + 24; // Include padding buffer
      tagBrowser.classList.add('is-open');
      tagBrowser.style.maxHeight = `${targetHeight}px`;
    });
  } else {
    tagBrowser.style.maxHeight = `${tagBrowser.scrollHeight}px`;
    requestAnimationFrame(() => {
      if (isBrowserOpen) return;
      tagBrowser.classList.remove('is-open');
      tagBrowser.style.maxHeight = '0px';
    });

    const onCloseEnd = (event) => {
      if (event.target !== tagBrowser) return;
      tagBrowser.removeEventListener('transitionend', onCloseEnd);
      if (!isBrowserOpen) {
        tagBrowser.hidden = true;
        tagBrowser.style.maxHeight = '';
      }
    };
    tagBrowser.addEventListener('transitionend', onCloseEnd);
  }
}

// Keep max-height accurate if window resizes while drawer is open
window.addEventListener('resize', () => {
  if (isBrowserOpen && !tagBrowser.hidden) {
    tagBrowser.style.maxHeight = `${tagBrowser.scrollHeight + 24}px`;
  }
});

// 0. Render Collapsible Tag Browser inside Header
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
      btn.className = 'tag-pill' + (activeTags.has(tag) ? ' active' : '');
      btn.textContent = tag;
      btn.setAttribute('aria-pressed', String(activeTags.has(tag)));
      btn.addEventListener('click', () => {
        toggleTag(tag, { openViewerImmediately: false });
      });
      row.appendChild(btn);
    });

    tagBrowser.appendChild(row);
  });

  if (isBrowserOpen && !tagBrowser.hidden) {
    tagBrowser.style.maxHeight = `${tagBrowser.scrollHeight + 24}px`;
  }
}

// Render removable active filter chips in the header bar
function renderActiveFilterBar() {
  if (activeTags.size === 0) {
    activeFilterBar.classList.add('hidden');
    activeFilterTags.innerHTML = '';
    return;
  }

  activeFilterBar.classList.remove('hidden');
  activeFilterTags.innerHTML = '';

  const prefix = document.createElement('span');
  prefix.className = 'active-filter-label';
  prefix.textContent = activeTags.size > 1 ? 'Matching all tags:' : 'Viewing tag:';
  activeFilterTags.appendChild(prefix);

  activeTags.forEach(tag => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'active-chip';
    chip.title = `Remove "${tag}" filter`;
    chip.innerHTML = `<span>${tag}</span><span aria-hidden="true">&times;</span>`;
    chip.addEventListener('click', () => {
      toggleTag(tag, { openViewerImmediately: !viewerOverlay.classList.contains('hidden') });
    });
    activeFilterTags.appendChild(chip);
  });
}

// 1. Render the Thumbnail Grid
function renderGrid(items) {
  galleryGrid.innerHTML = '';

  if (items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'No photos match all of the selected tags together.';
    galleryGrid.appendChild(empty);
    return;
  }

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
  if (currentPlaylist.length === 0) return;
  currentIndex = index;
  updateViewerContent();
  viewerOverlay.classList.remove('hidden');
}

function closeViewer() {
  viewerOverlay.classList.add('hidden');
}

// 3. Update the image, tags, and download link in the carousel
function updateViewerContent() {
  if (currentPlaylist.length === 0) {
    closeViewer();
    return;
  }

  if (currentIndex >= currentPlaylist.length) {
    currentIndex = 0;
  }

  const item = currentPlaylist[currentIndex];
  viewerImage.src = item.web;
  viewerTitle.textContent = `${item.title} ${item.date ? `(${item.date})` : ''} — ${currentIndex + 1} of ${currentPlaylist.length}`;
  downloadLink.href = item.full;

  viewerTags.innerHTML = '';
  const allTags = getAllTags(item);

  allTags.forEach(tag => {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'tag-pill' + (activeTags.has(tag) ? ' active' : '');
    pill.textContent = tag;
    pill.setAttribute('aria-pressed', String(activeTags.has(tag)));
    pill.addEventListener('click', () => {
      toggleTag(tag, { openViewerImmediately: true, ensureBrowserOpen: true });
    });
    viewerTags.appendChild(pill);
  });
}

// 4. Toggle a Tag in Multi-Select & Update Grid / Carousel
function toggleTag(tag, { openViewerImmediately = false, ensureBrowserOpen = false } = {}) {
  if (activeTags.has(tag)) {
    activeTags.delete(tag);
  } else {
    activeTags.add(tag);
  }

  if (ensureBrowserOpen && !isBrowserOpen) {
    setBrowserOpen(true);
  }

  applyActiveTagFilters({ openViewerImmediately });
}

function applyActiveTagFilters({ openViewerImmediately = false } = {}) {
  if (activeTags.size === 0) {
    currentPlaylist = [...archiveData];
  } else {
    const selectedList = Array.from(activeTags);
    currentPlaylist = archiveData.filter(item => {
      const itemTags = getAllTags(item);
      return selectedList.every(tag => itemTags.includes(tag));
    });
  }

  currentIndex = 0;
  renderActiveFilterBar();
  renderTagBrowser();
  renderGrid(currentPlaylist);

  if (openViewerImmediately) {
    updateViewerContent();
  }
}

// 5. Reset back to full homepage gallery
function resetHome() {
  activeTags.clear();
  currentPlaylist = [...archiveData];
  closeViewer();
  renderActiveFilterBar();
  renderTagBrowser();
  renderGrid(currentPlaylist);
}

// Carousel Navigation (Wraps around at ends)
function showNext() {
  if (currentPlaylist.length === 0) return;
  currentIndex = (currentIndex + 1) % currentPlaylist.length;
  updateViewerContent();
}

function showPrev() {
  if (currentPlaylist.length === 0) return;
  currentIndex = (currentIndex - 1 + currentPlaylist.length) % currentPlaylist.length;
  updateViewerContent();
}

// Event Listeners
toggleBrowserBtn.addEventListener('click', () => {
  setBrowserOpen(!isBrowserOpen);
});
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
