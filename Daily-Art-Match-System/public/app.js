// 本地记录收藏（只是前端，不连数据库）
let LOCAL_FAVS = new Set();

const API_BASE = "https://api.artic.edu/api/v1";
const BASE_FIELDS = [
  "id","title","artist_title","date_display","image_id","has_image",
  "medium_display","place_of_origin","classification_titles",
  "style_title","subject_titles","date_start","color"
].join(",");

// only classification_titles
const THEME_MAP = {
  "abstract":        { classification_titles: ["modern and contemporary art"] },
  "impressionism":   { classification_titles: ["european painting", "painting"] },
  "surrealism":      { classification_titles: ["modern and contemporary art"] },
  "modern":          { classification_titles: ["modern and contemporary art"] },

  "portraits":       { subject_titles: ["Portrait"] },
  "landscapes":      { subject_titles: ["Landscape","Seascape","Cityscape"] },
  "stilllife":       { subject_titles: ["Still life","Still-life"] },
  "flowers":         { subject_titles: ["Flower"] },
  "cityscapes":      { subject_titles: ["Cityscape"] },
  "animals":         { subject_titles: ["Animal"] },

  "sculpture":       { classification_titles: ["Sculpture"] },
  "photography":     { classification_titles: ["Photograph"] },
  "prints":          { classification_titles: ["Print", "Prints and drawing"] },
  "ceramics":        { classification_titles: ["Ceramics", "Vessel", "Drinking vessel"] },

  "century-21":      { classification_titles: ["modern and contemporary art"] }
};


const TOPIC_LABEL = {
  stilllife: "Still Life",
  "century-21": "21st Century",
};


const TOPIC_POOL = [
  {key: "portraits", label: "Portraits"},
  {key: "landscapes", label: "Landscapes"},
  {key: "stilllife", label: "Still Life"},
  {key: "flowers", label: "Flowers"},
  {key: "abstract", label: "Abstract"},
  {key: "modern", label: "Modern Art"},
  {key: "sculpture", label: "Sculpture"},
  {key: "photography", label: "Photography"},
  {key: "prints", label: "Prints"},
  {key: "ceramics", label: "Ceramics"},
];

const LIMIT = 60; 
const HEART_OUTLINE_SRC = "./heart.svg";      // 空心爱心
const HEART_FILLED_SRC  = "./redheart.svg";   // 实心爱心

// 用来记住当前收藏了哪些作品（用 id 存）
let favouriteIds = new Set(
  JSON.parse(localStorage.getItem("favourites") || "[]")
);

function saveFavourites() {
  localStorage.setItem("favourites", JSON.stringify([...favouriteIds]));
}


const $ = sel => document.querySelector(sel);
function iiif(image_id, width = 843){
  return `https://www.artic.edu/iiif/2/${image_id}/full/${width},/0/default.jpg`;
}


function testImageLoad(image_id, width = 843) {
  return new Promise((resolve) => {
    if (!image_id) {
      resolve(false);
      return;
    }
    
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = iiif(image_id, width);
    
    
    setTimeout(() => resolve(false), 3000);
  });
}

function createImageWithFallback(image_id, width, alt_text, isDetail = false) {
  if (!image_id) {
    return isDetail ? "Image not available" : "";
  }
  
  const img = document.createElement('img');
  img.src = iiif(image_id, width);
  img.alt = alt_text;
  img.style.width = '100%';
  img.style.height = '100%';
  img.style.objectFit = 'cover';
  
  img.onerror = function() {
    this.style.display = 'none';
    const placeholder = document.createElement('div');
    placeholder.className = 'image-placeholder';
    placeholder.textContent = 'Image unavailable';
    placeholder.style.cssText = `
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
      color: #999;
      font-size: ${isDetail ? '16px' : '12px'};
      background: #f5f5f5;
      border: 1px dashed #ddd;
      border-radius: 8px;
    `;
    this.parentNode.appendChild(placeholder);
  };
  
  return img.outerHTML;
}
function show(viewId){
  document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
  $(viewId).classList.add("active");
}
function titleCase(s){
  return s.replace(/\b\w/g, c => c.toUpperCase());
}


function buildDetailedDescription(artwork) {
  const parts = [];
  
  
  if (artwork.description) {
    const desc = artwork.description.replace(/<[^>]*>/g, '').trim();
   
    if (desc.length > 200) {
      const truncated = desc.substring(0, 200);
      const lastSpace = truncated.lastIndexOf(' ');
      parts.push(truncated.substring(0, lastSpace) + '...');
    } else {
      parts.push(desc);
    }
  } else if (artwork.thumbnail?.alt_text) {
    parts.push(artwork.thumbnail.alt_text);
  }
  
 
  const artistInfo = [];
  if (artwork.artist_display) {
    artistInfo.push(artwork.artist_display);
  } else if (artwork.artist_title) {
    artistInfo.push(artwork.artist_title);
  }
  
  const dateInfo = [];
  if (artwork.date_display) dateInfo.push(artwork.date_display);
  if (artwork.place_of_origin) dateInfo.push(artwork.place_of_origin);
  
  if (artistInfo.length > 0 && dateInfo.length > 0) {
    parts.push(`This work by ${artistInfo[0]} was created ${dateInfo.join(' in ')}.`);
  } else if (artistInfo.length > 0) {
    parts.push(`This work is by ${artistInfo[0]}.`);
  } else if (dateInfo.length > 0) {
    parts.push(`Created ${dateInfo.join(' in ')}.`);
  }
  
 
  const mediumInfo = [];
  if (artwork.medium_display) mediumInfo.push(artwork.medium_display);
  if (artwork.technique_titles && artwork.technique_titles.length > 0) {
    mediumInfo.push(`using ${artwork.technique_titles.slice(0, 2).join(', ')}`);
  }
  
  if (mediumInfo.length > 0) {
    parts.push(`The work is executed in ${mediumInfo.join(' ')}.`);
  }
  
 
  const classificationInfo = [];
  if (artwork.classification_titles && artwork.classification_titles.length > 0) {
    classificationInfo.push(artwork.classification_titles[0]); // 只取第一个分类
  }
  if (artwork.style_title) {
    classificationInfo.push(artwork.style_title);
  }
  
  if (classificationInfo.length > 0) {
    parts.push(`This ${classificationInfo[0]} exemplifies the artist's mastery of the medium.`);
  }
  
  
  if (artwork.subject_titles && artwork.subject_titles.length > 0) {
    parts.push(`The subject matter focuses on ${artwork.subject_titles[0]}.`);
  } else if (artwork.dimensions) {
    parts.push(`The work measures ${artwork.dimensions}.`);
  }
  
  
  if (artwork.credit_line && parts.length < 6) {
    const credit = artwork.credit_line;
    if (credit.length > 100) {
      parts.push(`This piece is part of the museum's permanent collection.`);
    } else {
      parts.push(`Collection: ${credit}.`);
    }
  }
  
  
  if (parts.length === 0) {
    const basicInfo = [];
    if (artwork.title) basicInfo.push(`"${artwork.title}"`);
    if (artwork.artist_title) basicInfo.push(`by ${artwork.artist_title}`);
    if (artwork.date_display) basicInfo.push(`from ${artwork.date_display}`);
    if (artwork.medium_display) basicInfo.push(`in ${artwork.medium_display}`);
    
    if (basicInfo.length > 0) {
      parts.push(`This artwork ${basicInfo.join(' ')}.`);
    }
  }
  
  
  return parts.slice(0, 6).join(' ');
}


async function fetchSearchBatch({
  classification_titles = [],
  subject_titles = [],
  page = 1,
  limit = LIMIT
} = {}) {


  if (classification_titles && classification_titles.length) {

    for (const classification of classification_titles) {
      const url = new URL(`${API_BASE}/artworks/search`);
      url.searchParams.set("q", classification);
      url.searchParams.set("fields", BASE_FIELDS);
      url.searchParams.set("limit", String(limit));
      url.searchParams.set("page", String(page));

      console.log("CLASSIFICATION SEARCH URL:", url.toString());
      try {
        const res = await fetch(url.toString());
        if (!res.ok) {
          const txt = await res.text();
          console.error("CLASSIFICATION SEARCH 失败:", res.status, txt);
          continue;
        }
        const json = await res.json();
        const results = json.data || [];
        if (results.length > 0) {
          console.log(`找到 ${results.length} 个 ${classification} 作品`);
          return results;
        }
      } catch (e) {
        console.error("CLASSIFICATION SEARCH 异常:", e);
        continue;
      }
    }
  }

  if (subject_titles && subject_titles.length) {

    for (const subject of subject_titles) {
      const url = new URL(`${API_BASE}/artworks/search`);
      url.searchParams.set("q", subject);
      url.searchParams.set("fields", BASE_FIELDS);
      url.searchParams.set("limit", String(limit));
      url.searchParams.set("page", String(page));

      console.log("SUBJECT SEARCH URL:", url.toString());
      try {
        const res = await fetch(url.toString());
        if (!res.ok) {
          const txt = await res.text();
          console.error("SUBJECT SEARCH 失败:", res.status, txt);
          continue;
        }
        const json = await res.json();
        const results = json.data || [];
        if (results.length > 0) {
          console.log(`找到 ${results.length} 个 ${subject} 作品`);
          return results;
        }
      } catch (e) {
        console.error("SUBJECT SEARCH 异常:", e);
        continue;
      }
    }
  }

  console.warn("没有提供有效的搜索条件");
  return [];
}




function matchesTheme(artwork, topic) {
  const q = THEME_MAP[topic];
  if (!q) return true;

  if (q.classification_titles && q.classification_titles.length > 0) {
    const hasMatchingClassification = q.classification_titles.some(classification => 
      (artwork.classification_titles || []).some(artClassification => 
        artClassification.toLowerCase().includes(classification.toLowerCase())
      )
    );
    if (hasMatchingClassification) return true;
  }
  
  
  if (q.subject_titles && q.subject_titles.length > 0) {
    const hasMatchingSubject = q.subject_titles.some(subject => 
      (artwork.subject_titles || []).some(artSubject => 
        artSubject.toLowerCase().includes(subject.toLowerCase())
      )
    );
    if (hasMatchingSubject) return true;
  }
  
  if (!q.classification_titles && !q.subject_titles) return true;
  
  return false; 
}

async function pickN(items, n=6, topic=null){
  const out = [];
  const seen = new Set();
  
  for (const it of items){
    
    if (!it || !it.image_id) {
      console.log("跳过没有 image_id 的作品:", it?.title || "Unknown");
      continue;
    }
    
    if (seen.has(it.image_id)) continue;
    
    
    if (topic && !matchesTheme(it, topic)) {
      console.log("跳过不匹配主题的作品:", it.title, "主题:", topic);
      continue;
    }
    
    
    console.log(`测试图片加载: ${it.title}`);
    const canLoad = await testImageLoad(it.image_id);
    if (!canLoad) {
      console.log("跳过无法加载图片的作品:", it.title);
      continue;
    }
    
    out.push(it);
    seen.add(it.image_id);
    if (out.length === n) break;
  }
  console.log(`从 ${items.length} 个作品中选择了 ${out.length} 个有图片的作品`);
  return out;
}

let CURRENT_TOPIC = null;

async function loadGrid(topic){
  CURRENT_TOPIC = topic;

  const nice = TOPIC_LABEL[topic] || topic.replace(/-/g," ");
  $("#grid-topic").textContent = titleCase(nice);
  show("#view-grid");

  const q = THEME_MAP[topic] || { subject_titles: ["Portrait"] };

  
  let page = 1 + Math.floor(Math.random() * 10);
  let pool = await fetchSearchBatch({ ...q, page });

  
  if (pool.length === 0) {
    page = 1;
    pool = await fetchSearchBatch({ ...q, page });
  }

  let tries = 0;
  while (pool.length < 6 && tries < 3){
    page = 1 + Math.floor(Math.random() * 10);
    const more = await fetchSearchBatch({ ...q, page });
    pool = pool.concat(more);
    tries++;
  }


  if (pool.length === 0) {
    console.warn("主题搜索无结果，尝试更宽泛的分类搜索...");
    
    const broadSearches = {
      "sculpture": { classification_titles: ["sculpture"] },
      "photography": { classification_titles: ["photography", "photograph"] },
      "prints": { classification_titles: ["print", "prints and drawing"] },
      "ceramics": { classification_titles: ["ceramics", "vessel", "drinking vessel"] },
      "portraits": { subject_titles: ["portrait", "person", "figure"] },
      "landscapes": { subject_titles: ["landscape", "nature", "mountain", "forest"] },
      "stilllife": { subject_titles: ["still life", "still-life", "objects"] },
      "flowers": { subject_titles: ["flower", "bloom", "garden"] },
      "cityscapes": { subject_titles: ["cityscape", "city", "urban"] },
      "animals": { subject_titles: ["animal", "bird", "dog", "cat"] },
      "abstract": { classification_titles: ["modern and contemporary art"] },
      "modern": { classification_titles: ["modern and contemporary art"] },
      "impressionism": { classification_titles: ["european painting", "painting"] },
      "surrealism": { classification_titles: ["modern and contemporary art"] }
    };
    
    const broadSearch = broadSearches[topic];
    if (broadSearch) {
      console.log("尝试更宽泛的搜索:", broadSearch);
      pool = await fetchSearchBatch({ ...broadSearch, page: 1 });
    }
  }

  console.log("pool.size =", pool.length, "sample:", pool[0]);
  
  
  const grid = $("#grid");
  grid.innerHTML = '<div style="text-align:center;padding:40px;color:#666;">Loading artworks with working images...</div>';
  
  const picks = await pickN(pool, 6, topic);
  renderGrid(picks);
}



function renderHomeTopics(){
  const choiceBox = document.querySelector("#view-home .choices");
  choiceBox.innerHTML = "";

  const shuffled = [...TOPIC_POOL].sort(() => Math.random() - 0.5);
  const picked = shuffled.slice(0,5);

  picked.forEach(t => {
    const btn = document.createElement("button");
    btn.className = "chip";
    btn.dataset.topic = t.key;
    btn.textContent = t.label;
    btn.addEventListener("click", () => loadGrid(t.key));
    choiceBox.appendChild(btn);
  });

  // Surprise me：从本轮 5 个里随机挑一个
  const surprise = document.createElement("button");
  surprise.className = "chip";
  surprise.dataset.topic = "surprise";
  surprise.textContent = "Surprise me ✨";
  surprise.addEventListener("click", () => {
    const random = picked[Math.floor(Math.random()*picked.length)].key;
    loadGrid(random);
  });
  choiceBox.appendChild(surprise);
}

function renderGrid(list) {
  const grid = $("#grid");
  grid.innerHTML = "";

  if (!list.length) {
    grid.innerHTML = `<p>No matches found. Try “Show another”.</p>`;
    return;
  }

  for (const art of list) {
    const imageHTML = createImageWithFallback(
      art.image_id,
      843,
      "Image of '" + (art.title || "Untitled") + "'"
    );

    const idStr = String(art.id);
    const isFav = favouriteIds.has(idStr);

    const card = document.createElement("article");
    card.className = "card";

    card.innerHTML = `
      <div class="media">
        ${imageHTML}
      </div>
      <div class="body">
        <p class="title">${art.title || "Untitled"}</p>
        <p class="sub">
          ${art.artist_title || "Unknown"}
          ${art.date_display ? " · " + art.date_display : ""}
        </p>

        <div class="card-actions">
          <button class="fav-btn"
                  data-id="${idStr}"
                  aria-label="Toggle favourite">
            <img class="heart-icon"
                 src="${isFav ? HEART_FILLED_SRC : HEART_OUTLINE_SRC}"
                 alt="favourite icon">
          </button>
        </div>
      </div>
    `;


    card.querySelector(".media").addEventListener("click", () => {
      openDetail(art.id);
    });


    const favBtn = card.querySelector(".fav-btn");
    favBtn.addEventListener("click", (e) => {
      e.stopPropagation(); 

      const img = favBtn.querySelector(".heart-icon");

      if (favouriteIds.has(idStr)) {

        favouriteIds.delete(idStr);
        img.src = HEART_OUTLINE_SRC;
      } else {

        favouriteIds.add(idStr);
        img.src = HEART_FILLED_SRC;
      }


      saveFavourites();
    });

    grid.appendChild(card);
  }

  console.log("renderGrid list len =", list.length);
}


// ---------- Render: Favourites ----------
async function renderFavouritesView() {
  const favGrid  = document.querySelector("#fav-grid");
  const emptyMsg = document.querySelector("#fav-empty");

  if (!favGrid || !emptyMsg) {
    console.warn("Favourites view not found in HTML");
    return;
  }

  if (favouriteIds.size === 0) {
    favGrid.innerHTML = "";
    emptyMsg.style.display = "block";
    show("#view-favourites");
    return;
  }

  emptyMsg.style.display = "none";
  favGrid.innerHTML =
    '<div class="muted" style="padding:40px;text-align:center;">Loading your favourites...</div>';

  const ids = Array.from(favouriteIds);
  const artworks = [];


  for (const id of ids) {
    try {
      const url = new URL(`${API_BASE}/artworks/${id}`);
      url.searchParams.set("fields", BASE_FIELDS);
      const res  = await fetch(url.toString());
      const json = await res.json();
      if (json && json.data) {
        artworks.push(json.data);
      }
    } catch (err) {
      console.error("Failed to fetch favourite artwork", id, err);
    }
  }

  favGrid.innerHTML = "";

  if (artworks.length === 0) {
    favGrid.innerHTML =
      "<p class='muted'>We couldn't load your favourites. Please try again.</p>";
    return;
  }

  // 3. 把每一个收藏渲染成 card
  artworks.forEach((art) => {
    const card = document.createElement("article");
    card.className = "card";
    card.setAttribute("role", "listitem");

    const idStr = String(art.id);
    const isFav = favouriteIds.has(idStr);

    const imageHTML = createImageWithFallback(
      art.image_id,
      843,
      `Image of '${art.title || "Untitled"}'`
    );

    card.innerHTML = `
      <div class="media">${imageHTML}</div>
      <div class="body">
        <p class="title">${art.title || "Untitled"}</p>
        <p class="sub">
          ${art.artist_title || "Unknown"}${
            art.date_display ? " · " + art.date_display : ""
          }
        </p>
        <button class="fav-btn" data-art-id="${idStr}">
          <img
            class="heart-icon"
            src="${isFav ? HEART_FILLED_SRC : HEART_OUTLINE_SRC}"
            alt="${isFav ? "Remove from favourites" : "Add to favourites"}"
          />
        </button>
      </div>
    `;

    // 点图片 → 打开详情
    const media = card.querySelector(".media");
    if (media) {
      media.addEventListener("click", () => {
        openDetail(art.id);
      });
    }

    // 点爱心 → 取消 / 添加收藏
    const favBtn = card.querySelector(".fav-btn");
    if (favBtn) {
      favBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const img = favBtn.querySelector(".heart-icon");

        if (favouriteIds.has(idStr)) {
          favouriteIds.delete(idStr);
          if (img) img.src = HEART_OUTLINE_SRC;
        } else {
          favouriteIds.add(idStr);
          if (img) img.src = HEART_FILLED_SRC;
        }

        saveFavourites();
      });
    }

    favGrid.appendChild(card);
  });

  // 最后切换到收藏视图
  show("#view-favourites");
}





// ---------- Render: Detail ----------
async function openDetail(id){
  const url = new URL(`${API_BASE}/artworks/${id}`);
  url.searchParams.set("fields", [
    "id","title","artist_title","date_display","image_id",
    "medium_display","place_of_origin","classification_titles",
    "style_title","subject_titles","thumbnail","provenance_text","description",
    "artist_display","dimensions","credit_line","inscriptions","publication_history",
    "exhibition_history","artist_bio","gallery_title","department_title","technique_titles"
  ].join(","));
  const res = await fetch(url.toString());
  const { data } = await res.json();
  renderDetail(data);
  show("#view-detail");
}

function renderDetail(a){
  $("#detail-title").textContent = a.title || "Untitled";
  $("#detail-media").innerHTML = createImageWithFallback(a.image_id, 1200, `Image of '${a.title || "Untitled"}' by ${a.artist_title || "Unknown"}`, true);
  $("#d-artist").textContent = a.artist_display || a.artist_title || "Unknown";
  $("#d-date").textContent = a.date_display || "—";
  $("#d-medium").textContent = a.medium_display || "—";
  
  
  const additionalInfo = [];
  if (a.dimensions) additionalInfo.push(`Dimensions: ${a.dimensions}`);
  if (a.place_of_origin) additionalInfo.push(`Origin: ${a.place_of_origin}`);
  if (a.technique_titles && a.technique_titles.length > 0) {
    additionalInfo.push(`Technique: ${a.technique_titles.join(', ')}`);
  }
  if (a.credit_line) additionalInfo.push(`Collection: ${a.credit_line}`);
  if (a.gallery_title) additionalInfo.push(`Gallery: ${a.gallery_title}`);
  
  
  if (additionalInfo.length > 0) {
    const additionalHTML = additionalInfo.map(info => `<div class="desc-paragraph additional-info">${info}</div>`).join('');
    $("#d-desc").innerHTML += additionalHTML;
  }

  const tags = [];
  (a.classification_titles || []).slice(0,2).forEach(t => tags.push(t));
  if (a.style_title) tags.push(a.style_title);
  $("#d-tags").innerHTML = tags.slice(0,3).map(t => `<span class="tag">${t}</span>`).join("");


  const detailedDesc = buildDetailedDescription(a);
  
  if (detailedDesc) {
   
    const cleanText = detailedDesc.replace(/<[^>]*>/g, '').trim();

    const normalizedText = cleanText.replace(/\s+/g, ' ');
    
  
    $("#d-desc").innerHTML = `<div class="desc-paragraph">${normalizedText}</div>`;
  } else {
    $("#d-desc").textContent = "";
  }

  $("#d-aic").href = `https://www.artic.edu/artworks/${a.id}`;
}

// ---------- Wire events ----------
document.querySelectorAll("#view-home .chip").forEach(btn => {
  btn.addEventListener("click", () => {
    if (btn.dataset.topic === "surprise") {
      const keys = TOPIC_POOL.map(t => t.key);
      const randomTopic = keys[Math.floor(Math.random() * keys.length)];
      loadGrid(randomTopic);
    } else {
      loadGrid(btn.dataset.topic);
    }
  });
});

$("#btn-another").addEventListener("click", () => {
  if (CURRENT_TOPIC) loadGrid(CURRENT_TOPIC);
});
$("#btn-back1").addEventListener("click", () => show("#view-home"));
$("#btn-back2").addEventListener("click", () => show("#view-grid"));

// 新增：打开收藏页
$("#btn-favs-view").addEventListener("click", () => {
  renderFavouritesView();
});

// 新增：收藏页返回结果列表
$("#btn-back3").addEventListener("click", () => show("#view-grid"));

$("#home-another").addEventListener("click", renderHomeTopics);

// init
loadFavourites();   // ✅ 确保一开始就从 localStorage 读收藏
renderHomeTopics();
show("#view-home");
