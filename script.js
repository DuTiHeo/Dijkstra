const canvas = document.getElementById('networkCanvas');
const ctx = canvas.getContext('2d');
const logDiv = document.getElementById('log');
const networkInput = document.getElementById('networkInput');

let nodes = [];
let edges = [];
let sourceNode = null;
let isDrawingEdge = null;

// Khởi tạo kích thước canvas
function resize() {
    canvas.width = canvas.parentElement.clientWidth - 680;
    canvas.height = window.innerHeight - 150;
}
window.onresize = resize;
resize();

// Yêu cầu 4: Đối tượng Node hỗ trợ tên tùy chỉnh
function Node(x, y, name) {
    this.x = x;
    this.y = y;
    this.name = name; // Tên nút (Ví dụ: PC, Switch...)
    this.dist = Infinity;
    this.prev = null;
}

// Yêu cầu 2: Đồng bộ từ Canvas ngược lại Textarea
function syncToTextarea() {
    let text = "";
    // 1. Thêm các nút đơn lẻ (không có kết nối)
    const connectedNodes = new Set();
    edges.forEach(e => {
        connectedNodes.add(e.from.name);
        connectedNodes.add(e.to.name);
    });

    nodes.forEach(n => {
        if (!connectedNodes.has(n.name)) {
            text += n.name + "\n";
        }
    });

    // 2. Thêm các cạnh (tránh lặp lại vì là vô hướng)
    const processedEdges = new Set();
    edges.forEach(e => {
        let pair = [e.from.name, e.to.name].sort().join("-");
        if (!processedEdges.has(pair)) {
            text += `${e.from.name} ${e.to.name} ${e.weight}\n`;
            processedEdges.add(pair);
        }
    });
    networkInput.value = text.trim();
}

// Yêu cầu 1 & 3: Xây dựng mạng từ Textarea và dọn dẹp dữ liệu
function buildFromText() {
    const lines = networkInput.value.split('\n');
    const newNodesMap = new Map();
    const newEdges = [];
    
    // Tạm thời lưu vị trí cũ nếu tên trùng nhau để không bị nhảy hình
    const oldPositions = new Map();
    nodes.forEach(n => oldPositions.set(n.name, {x: n.x, y: n.y}));

    lines.forEach(line => {
        const parts = line.trim().split(/\s+/);
        
        // Bỏ qua dòng chỉ có trọng số hoặc rỗng (Yêu cầu 1)
        if (parts.length === 0 || (parts.length === 1 && !isNaN(parts[0]))) return;
        if (parts.length === 2 && !isNaN(parts[1])) return; // "R1 8" -> bỏ qua

        // Xử lý tạo nút
        parts.forEach((name, index) => {
            if (index < 2 && isNaN(name) && !newNodesMap.has(name)) {
                let pos = oldPositions.get(name) || { 
                    x: Math.random() * (canvas.width - 100) + 50, 
                    y: Math.random() * (canvas.height - 100) + 50 
                };
                newNodesMap.set(name, new Node(pos.x, pos.y, name));
            }
        });

        // Xử lý tạo cạnh (Nếu có đủ 3 phần tử)
        if (parts.length >= 3) {
            const fromNode = newNodesMap.get(parts[0]);
            const toNode = newNodesMap.get(parts[1]);
            const weight = parseInt(parts[2]);
            if (fromNode && toNode && !isNaN(weight)) {
                newEdges.push({ from: fromNode, to: toNode, weight: weight });
                newEdges.push({ from: toNode, to: fromNode, weight: weight });
            }
        }
    });

    nodes = Array.from(newNodesMap.values());
    edges = newEdges;
    
    // Sắp xếp lại vị trí hình tròn nếu là mạng mới hoàn toàn
    if (oldPositions.size === 0) arrangeNodesInCircle();
    
    draw();
    syncToTextarea(); // Yêu cầu 3: Tự dọn dẹp textarea
}

function arrangeNodesInCircle() {
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 50;
    nodes.forEach((n, i) => {
        const angle = (i / nodes.length) * 2 * Math.PI;
        n.x = centerX + radius * Math.cos(angle);
        n.y = centerY + radius * Math.sin(angle);
    });
}

// Vẽ đồ thị
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    edges.forEach(edge => {
        ctx.beginPath();
        ctx.moveTo(edge.from.x, edge.from.y);
        ctx.lineTo(edge.to.x, edge.to.y);
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 2;
        ctx.stroke();
        
        const midX = (edge.from.x + edge.to.x) / 2;
        const midY = (edge.from.y + edge.to.y) / 2;
        ctx.fillStyle = "red";
        ctx.fillText(edge.weight, midX, midY);
    });

    nodes.forEach(node => {
        ctx.beginPath();
        ctx.arc(node.x, node.y, 25, 0, Math.PI * 2);
        ctx.fillStyle = (node === sourceNode) ? "#10b981" : "#2563eb";
        ctx.fill();
        ctx.fillStyle = "white";
        ctx.textAlign = "center";
        ctx.fillText(node.name, node.x, node.y + 5);
        if (node.dist !== Infinity) {
            ctx.fillStyle = "black";
            ctx.fillText("d=" + node.dist, node.x, node.y - 30);
        }
    });
}

// Xử lý click chuột (Cập nhật để hỗ trợ đặt tên)
canvas.addEventListener('mousedown', e => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const clickedNode = nodes.find(n => Math.hypot(n.x - x, n.y - y) < 25);

    if (e.button === 0) {
        if (clickedNode) {
            isDrawingEdge = clickedNode;
        } else {
            const name = prompt("Nhập tên thiết bị:", "R" + nodes.length);
            if (name) {
                nodes.push(new Node(x, y, name));
                syncToTextarea(); // Đồng bộ ngay khi tạo nút
            }
        }
    } else if (e.button === 2 && clickedNode) {
        sourceNode = clickedNode;
    }
    draw();
});

canvas.addEventListener('mouseup', e => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const targetNode = nodes.find(n => Math.hypot(n.x - x, n.y - y) < 25);

    if (isDrawingEdge && targetNode && isDrawingEdge !== targetNode) {
        const weight = prompt("Nhập trọng số:", "10");
        if (weight) {
            edges.push({ from: isDrawingEdge, to: targetNode, weight: parseInt(weight) });
            edges.push({ from: targetNode, to: isDrawingEdge, weight: parseInt(weight) });
            syncToTextarea(); // Đồng bộ ngay khi nối cạnh
        }
    }
    isDrawingEdge = null;
    draw();
});

canvas.oncontextmenu = (e) => e.preventDefault();

// Dijkstra (Sửa lại log dùng name thay vì id)
async function runDijkstra() {
    if (!sourceNode) return alert("Chọn nút nguồn!");
    nodes.forEach(n => { n.dist = Infinity; n.prev = null; });
    sourceNode.dist = 0;
    let unvisited = [...nodes];
    logDiv.innerHTML = `Bắt đầu từ <b>${sourceNode.name}</b><br>`;

    while (unvisited.length > 0) {
        unvisited.sort((a, b) => a.dist - b.dist);
        let u = unvisited.shift();
        if (u.dist === Infinity) break;

        logDiv.innerHTML += `Xét <b>${u.name}</b><br>`;
        edges.filter(e => e.from === u).forEach(edge => {
            let v = edge.to;
            if (u.dist + edge.weight < v.dist) {
                v.dist = u.dist + edge.weight;
                v.prev = u;
            }
        });
        draw();
        await new Promise(r => setTimeout(r, 400));
    }
    showTable();
}

function showTable() {
    let html = `<table><tr><th>Đích</th><th>Cost</th><th>Next Hop</th></tr>`;
    nodes.forEach(n => {
        let hop = "-";
        if (n !== sourceNode && n.dist !== Infinity) {
            let curr = n;
            while (curr.prev && curr.prev !== sourceNode) curr = curr.prev;
            hop = curr.name;
        }
        html += `<tr><td>${n.name}</td><td>${n.dist}</td><td>${n === sourceNode ? 'Local' : hop}</td></tr>`;
    });
    document.getElementById('routing-table-container').innerHTML = html + "</table>";
}

function resetCanvas() {
    nodes = []; edges = []; sourceNode = null;
    networkInput.value = "";
    logDiv.innerHTML = "Đã xóa.";
    draw();
}

draw();