const bookData = {
    huffman: { 
        title: "Huffman Coding", 
        color: "#8b1010",
        info: `
            <strong>Huffman Kodlaması</strong>, kayıpsız bir veri sıkıştırma algoritmasıdır.<br><br>
            <strong>Nasıl Çalışır?</strong><br>
            1. Metindeki her karakterin frekansı hesaplanır.<br>
            2. En az tekrar eden karakterler yaprak kabul edilip, birleştirilerek yukarı doğru bir ikili ağaç (binary tree) oluşturulur.<br>
            3. Ağacın kökünden yapraklara inerken sol dallara <strong>0</strong>, sağ dallara <strong>1</strong> verilir.<br><br>
            Bu sayede çok tekrar eden harfler kısa kodlar alır ve genel boyut küçülür.
        `
    },
    lzw: { 
        title: "LZW Algoritması", 
        color: "#1034a6",
        info: `
            <strong>Lempel-Ziv-Welch (LZW)</strong>, sözlük tabanlı kayıpsız bir veri sıkıştırma yöntemidir.<br><br>
            <strong>Nasıl Çalışır?</strong><br>
            1. Metindeki tekil karakterlerden başlangıç bir "Sözlük" oluşturulur.<br>
            2. Metin karakter karakter okunur.<br>
            3. Yan yana gelen harfler sözlükte yoksa, yeni bir kodla sözlüğe eklenir.<br>
            4. Varsa, daha uzun bir eşleşme aranır.<br><br>
            Uzun kelimeler zamanla tek bir sayısal koda dönüştüğü için büyük verilerde yüksek sıkıştırma sağlar.
        `
    }
};

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

function takeBook(type) {
    const overlay = document.getElementById('reading-overlay');
    const coverTitle = document.getElementById('cover-title');
    const coverDesign = document.getElementById('cover-front-design');
    const pageTitle = document.getElementById('page-title');
    const cover = document.getElementById('active-cover');
    
    const leftPageTitle = document.getElementById('left-page-title');
    const leftPageInfo = document.getElementById('left-page-info');

    coverTitle.innerText = bookData[type].title;
    pageTitle.innerText = bookData[type].title;
    coverDesign.style.background = bookData[type].color;
    
    leftPageTitle.innerText = bookData[type].title + " Nedir?";
    leftPageInfo.innerHTML = bookData[type].info;

    const huffmanApp = document.getElementById('huffman-app');
    const lzwApp = document.getElementById('lzw-app');

    if (type === 'huffman') {
        huffmanApp.style.display = 'block';
        lzwApp.style.display = 'none';
        leftPageTitle.style.color = "#8b1010";
        leftPageTitle.style.borderBottomColor = "#8b1010";
    } else if (type === 'lzw') {
        huffmanApp.style.display = 'none';
        lzwApp.style.display = 'block';
        leftPageTitle.style.color = "#1034a6";
        leftPageTitle.style.borderBottomColor = "#1034a6";
    }

    overlay.classList.remove('hidden');
    setTimeout(() => { cover.classList.add('open'); }, 600);
}

function putBack() {
    const overlay = document.getElementById('reading-overlay');
    const cover = document.getElementById('active-cover');
    cover.classList.remove('open');
    setTimeout(() => { overlay.classList.add('hidden'); }, 1000);
}

class HuffmanNode {
    constructor(char, freq, left = null, right = null) {
        this.char = char;
        this.freq = freq;
        this.left = left;
        this.right = right;
        this.x = 0;
        this.y = 0;
        this.depth = 0;
        this.pathId = ""; 
    }
}

let huffmanCodes = {};
let pathToCharMap = {}; 
let globalEncodedBinaryStr = ""; 

async function runHuffman() {
    const text = document.getElementById('huffman-input').value;
    if (!text) return alert("Lütfen sıkıştırılacak bir metin girin!");

    document.getElementById('compress-btn').disabled = true;
    document.getElementById('decode-btn').style.display = 'none';
    document.getElementById('huffman-decode-container').style.display = 'none';
    document.getElementById('huffman-output-container').innerHTML = "";
    
    const svg = document.getElementById('tree-svg');
    svg.innerHTML = ""; 

    const freqMap = {};
    for (let char of text) {
        freqMap[char] = (freqMap[char] || 0) + 1;
    }
    
    let html = `<table class="freq-table"><tr>`;
    Object.keys(freqMap).forEach(k => html += `<th>${k}</th>`);
    html += `</tr><tr>`;
    Object.keys(freqMap).forEach(k => html += `<td>${freqMap[k]}</td>`);
    html += `</tr></table>`;
    document.getElementById('huffman-table-container').innerHTML = html;

    let nodes = Object.keys(freqMap).map(char => new HuffmanNode(char, freqMap[char]));
    let leaves = [...nodes]; 
    let mergeHistory = [];   

    while (nodes.length > 1) {
        nodes.sort((a, b) => a.freq - b.freq);
        let left = nodes.shift();
        let right = nodes.shift();
        let parent = new HuffmanNode(null, left.freq + right.freq, left, right);
        mergeHistory.push({ parent, left, right }); 
        nodes.push(parent);
    }
    const root = nodes[0];
    
    calculateTreeCoords(root);

    let minX = 9999, maxX = 0;
    function findBounds(node) {
        if(!node) return;
        if(node.x < minX) minX = node.x;
        if(node.x > maxX) maxX = node.x;
        findBounds(node.left); findBounds(node.right);
    }
    findBounds(root);
    svg.setAttribute('width', Math.max(maxX + 50, svg.parentElement.clientWidth));
    svg.setAttribute('height', '350');

    huffmanCodes = {};
    pathToCharMap = {};
    generateCodes(root, "");

    for (let leaf of leaves) {
        drawSingleNode(svg, leaf);
        await sleep(150); 
    }

    await sleep(500);

    for (let step of mergeHistory) {
        await sleep(400);
        drawLine(svg, step.parent.x, step.parent.y, step.left.x, step.left.y, "0", step.left.pathId);
        drawLine(svg, step.parent.x, step.parent.y, step.right.x, step.right.y, "1", step.right.pathId);
        drawSingleNode(svg, step.parent);
    }

    globalEncodedBinaryStr = text.split('').map(char => huffmanCodes[char]).join('');
    let spacedText = text.split('').map(char => huffmanCodes[char]).join(' ');
    document.getElementById('huffman-output-container').innerHTML = `<strong>Şifrelenmiş Metin:</strong> <br> ${spacedText}`;

    document.getElementById('compress-btn').disabled = false;
    document.getElementById('decode-btn').style.display = 'inline-block';
}

function calculateTreeCoords(root) {
    function assignDepthAndPath(node, depth, pathId) {
        if (!node) return;
        node.depth = depth;
        node.pathId = pathId;
        assignDepthAndPath(node.left, depth + 1, pathId + "0");
        assignDepthAndPath(node.right, depth + 1, pathId + "1");
    }
    assignDepthAndPath(root, 0, "");

    let leafCount = 0;
    const xSpacing = 70; 
    const ySpacing = 70; 
    const topMargin = 30;

    function assignXY(node) {
        if (!node) return 0;
        if (!node.left && !node.right) {
            node.x = (++leafCount) * xSpacing;
            node.y = node.depth * ySpacing + topMargin;
            return node.x;
        }
        let leftX = assignXY(node.left);
        let rightX = assignXY(node.right);
        
        node.x = (leftX + rightX) / 2;
        node.y = node.depth * ySpacing + topMargin;
        return node.x;
    }
    assignXY(root);
}

function drawSingleNode(svg, node) {
    let group = document.createElementNS("http://www.w3.org/2000/svg", "g");
    
    let circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", node.x);
    circle.setAttribute("cy", node.y);
    circle.setAttribute("r", 22); 
    circle.setAttribute("class", "node-circle");
    circle.setAttribute("id", `node-${node.pathId}`); 
    group.appendChild(circle);

    let text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", node.x);
    text.setAttribute("y", node.y + 1);
    text.setAttribute("class", "node-text");
    text.textContent = node.char !== null ? `${node.char}:${node.freq}` : node.freq;
    group.appendChild(text);

    svg.appendChild(group);
}

function drawLine(svg, pX, pY, cX, cY, label, edgePathId) {
    let line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", pX);
    line.setAttribute("y1", pY + 22); 
    line.setAttribute("x2", cX);
    line.setAttribute("y2", cY - 22); 
    line.setAttribute("class", "edge-line");
    line.setAttribute("id", `edge-${edgePathId}`); 
    svg.insertBefore(line, svg.firstChild); 

    let textX = (pX + cX) / 2;
    let textY = (pY + cY) / 2;
    let text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", textX - 8);
    text.setAttribute("y", textY - 8);
    text.setAttribute("class", "edge-label");
    text.textContent = label;
    svg.insertBefore(text, svg.firstChild);
}

function generateCodes(node, currentCode) {
    if (!node) return;
    if (node.char !== null) {
        huffmanCodes[node.char] = currentCode;
        pathToCharMap[currentCode] = node.char;
    }
    generateCodes(node.left, currentCode + "0");
    generateCodes(node.right, currentCode + "1");
}

async function decodeHuffman() {
    const decodeContainer = document.getElementById('huffman-decode-container');
    const decodeBtn = document.getElementById('decode-btn');
    
    decodeBtn.disabled = true;
    decodeContainer.style.display = 'block';
    decodeContainer.innerHTML = "<strong>Çözülen Metin: </strong>";
    
    let currentPath = "";
    let decodedText = "";

    document.getElementById(`node-`).classList.add('highlight-node');
    await sleep(500);

    for (let i = 0; i < globalEncodedBinaryStr.length; i++) {
        let bit = globalEncodedBinaryStr[i];
        currentPath += bit; 

        let edgeEl = document.getElementById(`edge-${currentPath}`);
        let nodeEl = document.getElementById(`node-${currentPath}`);
        
        if(edgeEl) edgeEl.classList.add('highlight-edge');
        if(nodeEl) nodeEl.classList.add('highlight-node');
        
        await sleep(500); 

        if (pathToCharMap[currentPath]) {
            let foundChar = pathToCharMap[currentPath];
            decodedText += foundChar;
            decodeContainer.innerHTML = `<strong>Çözülen Metin: </strong> <span style="color:white;">${decodedText}</span>`;
            
            await sleep(500); 
            
            document.querySelectorAll('.highlight-node, .highlight-edge').forEach(el => {
                el.classList.remove('highlight-node');
                el.classList.remove('highlight-edge');
            });
            
            currentPath = "";
            document.getElementById(`node-`).classList.add('highlight-node');
            await sleep(300);
        }
    }

    document.getElementById(`node-`).classList.remove('highlight-node');
    decodeBtn.disabled = false;
}

let lzwDictionary = {};
let lzwDictSize = 0;

async function runLZW() {
    const text = document.getElementById('lzw-input').value;
    if (!text) return alert("Lütfen sıkıştırılacak bir metin girin!");

    const btn = document.getElementById('lzw-compress-btn');
    const infoBox = document.getElementById('lzw-step-info');
    const outputBox = document.getElementById('lzw-output-box');
    const table = document.getElementById('lzw-dict-table');

    btn.disabled = true;
    outputBox.innerHTML = "";
    table.innerHTML = "<tr><th>Kod</th><th>Dizi (Kelime)</th></tr>";
    
    lzwDictionary = {};
    lzwDictSize = 1; 

    let uniqueChars = [...new Set(text.split(''))];
    for (let char of uniqueChars) {
        lzwDictionary[char] = lzwDictSize++;
        table.innerHTML += `<tr><td>${lzwDictionary[char]}</td><td>${char}</td></tr>`;
    }

    infoBox.innerHTML = "Başlangıç sözlüğü metindeki tekil karakterlerle oluşturuldu.";
    await sleep(1500);

    let w = "";
    let outputCodes = [];

    for (let i = 0; i < text.length; i++) {
        let K = text[i];
        let wk = w + K;

        infoBox.innerHTML = `Okunan harf: <strong>${K}</strong> | Test edilen: <strong>"${wk}"</strong>`;
        await sleep(800);

        if (lzwDictionary[wk]) {
            w = wk;
            infoBox.innerHTML = `"${wk}" sözlükte VAR. Birleştirmeye devam ediliyor...`;
            await sleep(800);
        } else {
            let codeOut = lzwDictionary[w];
            outputCodes.push(codeOut);
            outputBox.innerHTML = outputCodes.join(" - ");
            
            infoBox.innerHTML = `"${wk}" sözlükte YOK! <br> Çıktıya <strong>${codeOut}</strong> ("${w}") eklendi. <br> Yeni dizi <strong>"${wk}"</strong> sözlüğe ekleniyor.`;
            
            lzwDictionary[wk] = lzwDictSize++;
            
            let newRow = document.createElement('tr');
            newRow.className = 'flash-row';
            newRow.innerHTML = `<td>${lzwDictionary[wk]}</td><td>${wk}</td>`;
            table.appendChild(newRow);
            
            table.parentElement.scrollTop = table.parentElement.scrollHeight;

            await sleep(1200); 
            newRow.classList.remove('flash-row'); 

            w = K;
        }
    }

    if (w !== "") {
        let codeOut = lzwDictionary[w];
        outputCodes.push(codeOut);
        outputBox.innerHTML = outputCodes.join(" - ");
        infoBox.innerHTML = `Döngü bitti. Son kalan "${w}" (Kod: ${codeOut}) çıktıya eklendi. <strong>Sıkıştırma Tamamlandı!</strong>`;
    }

    btn.disabled = false;
}