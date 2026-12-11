const form = document.getElementById('form');
const search = document.getElementById('search');
const result = document.getElementById('result');
const more = document.getElementById('more');

const apiURL = 'https://api.lyrics.ovh';

async function fetchData(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Request failed (${response.status}).`);
  }

  return response.json();
}

function showMessage(message) {
  result.replaceChildren();
  more.replaceChildren();

  const paragraph = document.createElement('p');
  paragraph.textContent = message;
  result.appendChild(paragraph);
}

// Search by song or artist
async function searchSongs(term) {
  showMessage('Searching...');

  try {
    const data = await fetchData(
      `${apiURL}/suggest/${encodeURIComponent(term)}`
    );
    showDataSafe(data);
  } catch (error) {
    console.error('Unable to search for songs:', error);
    showMessage('Unable to search right now. Please try again.');
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();

  const searchTerm = search.value.trim();

  if (!searchTerm) {
    showMessage('Please type in a search term.');
    return;
  }

  searchSongs(searchTerm);
});

// Show song and artist in the DOM
// NOTE: Yes, this uses the insecure .innerHTML.
function showDataUnsafe(lyrics) {
  result.innerHTML = `
    <ul class="songs">
      ${lyrics.data
        .map(
          (song) => `<li>
      <span><strong>${song.artist.name}</strong> - ${song.title}</span>
      <button class="btn" data-artist="${song.artist.name}" data-songtitle="${song.title}">Get Lyrics</button>
    </li>`
        )
        .join('')}
    </ul>
  `;

  if (lyrics.prev || lyrics.next) {
    more.innerHTML = `
      ${
        lyrics.prev
          ? `<button class="btn" onclick="getMoreSongs('${lyrics.prev}')">Prev</button>`
          : ''
      }
      ${
        lyrics.next
          ? `<button class="btn" onclick="getMoreSongs('${lyrics.next}')">Next</button>`
          : ''
      }
    `;
  } else {
    more.innerHTML = '';
  }
}

function showDataSafe(lyrics) {
  result.replaceChildren();
  more.replaceChildren();

  if (!Array.isArray(lyrics.data) || lyrics.data.length === 0) {
    showMessage('No songs found. Try another search.');
    return;
  }

  const ul = document.createElement('ul');
  ul.className = 'songs';

  lyrics.data.forEach((song) => {
    const li = document.createElement('li');
    const span = document.createElement('span');
    const strong = document.createElement('strong');

    strong.textContent = song.artist.name;
    span.append(strong, ` - ${song.title}`);

    const button = document.createElement('button');
    button.className = 'btn';
    button.type = 'button';
    button.textContent = 'Get Lyrics';
    button.dataset.artist = song.artist.name;
    button.dataset.songtitle = song.title;

    li.append(span, button);
    ul.appendChild(li);
  });

  result.appendChild(ul);

  if (lyrics.prev) {
    addPageButton('Prev', lyrics.prev);
  }

  if (lyrics.next) {
    addPageButton('Next', lyrics.next);
  }
}

function addPageButton(label, url) {
  const button = document.createElement('button');
  button.className = 'btn';
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', () => getMoreSongs(url));
  more.appendChild(button);
}

async function getMoreSongs(url) {
  let pageUrl;

  try {
    pageUrl = new URL(url, apiURL);
  } catch (error) {
    console.error('Invalid song results page URL:', error);
    showMessage('Unable to load more songs. Please try your search again.');
    return;
  }

  if (pageUrl.origin !== apiURL) {
    showMessage('Unable to load more songs. Please try your search again.');
    return;
  }

  showMessage('Loading songs...');

  try {
    const data = await fetchData(pageUrl.href);
    showDataSafe(data);
  } catch (error) {
    console.error('Unable to load more songs:', error);
    showMessage('Unable to load more songs. Please try again.');
  }
}

result.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-artist]');

  if (button && result.contains(button)) {
    getLyrics(button.dataset.artist, button.dataset.songtitle);
  }
});

async function getLyrics(artist, songTitle) {
  result.replaceChildren();
  more.replaceChildren();
  showMessage('Loading lyrics...');

  try {
    const data = await fetchData(
      `${apiURL}/v1/${encodeURIComponent(artist)}/${encodeURIComponent(
        songTitle
      )}`
    );

    if (data.error || typeof data.lyrics !== 'string') {
      showMessage(data.error || 'Lyrics are unavailable for this song.');
      return;
    }

    result.replaceChildren();

    const heading = document.createElement('h2');
    const artistName = document.createElement('strong');
    artistName.textContent = artist;
    heading.append(artistName, ` - ${songTitle}`);
    result.appendChild(heading);

    const lyrics = document.createElement('span');
    const lines = data.lyrics.split(/\r\n|\r|\n/);

    lines.forEach((line, index) => {
      lyrics.append(line);
      if (index < lines.length - 1) {
        lyrics.appendChild(document.createElement('br'));
      }
    });

    result.appendChild(lyrics);
  } catch (error) {
    console.error('Unable to load lyrics:', error);
    showMessage('Unable to load lyrics right now. Please try again.');
  }
}
