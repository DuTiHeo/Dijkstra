const canvas = document.getElementById("networkCanvas");
const ctx = canvas.getContext("2d");
const logDiv = document.getElementById("log");

let nodes = [];
let edges = [];
let sourceNode = null;
let draggingNode = null;
let isDrawingEdge = null;

// Khởi tạo kích thước canvas
function resize() {
  canvas.width = canvas.parentElement.clientWidth - 680; // Trừ đi 2 panel 2 bên
  canvas.height = window.innerHeight - 150;
}
window.onresize = resize;
resize();

// Đối tượng Node (Router)
function Node(x, y, id) {
  this.x = x;
  this.y = y;
  this.id = id;
  this.dist = Infinity;
  this.prev = null;
}

// Vẽ Canvas
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Vẽ các cạnh (Link)
  edges.forEach((edge) => {
    ctx.beginPath();
    ctx.moveTo(edge.from.x, edge.from.y);
    ctx.lineTo(edge.to.x, edge.to.y);
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Vẽ trọng số (Weight)
    const midX = (edge.from.x + edge.to.x) / 2;
    const midY = (edge.from.y + edge.to.y) / 2;
    ctx.fillStyle = "red";
    ctx.font = "bold 14px Arial";
    ctx.fillText(edge.weight, midX, midY - 5);
  });

  // Vẽ các nút (Router)
  nodes.forEach((node) => {
    ctx.beginPath();
    ctx.arc(node.x, node.y, 20, 0, Math.PI * 2);
    ctx.fillStyle = node === sourceNode ? "#10b981" : "#2563eb";
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.stroke();

    ctx.fillStyle = "#fff";
    ctx.font = "12px Arial";
    ctx.textAlign = "center";
    ctx.fillText("R" + node.id, node.x, node.y + 5);

    if (node.dist !== Infinity && node.dist !== 0) {
      ctx.fillStyle = "#334155";
      ctx.fillText("d=" + node.dist, node.x, node.y - 25);
    }
  });
}

// Xử lý sự kiện chuột
canvas.addEventListener("mousedown", (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  const clickedNode = nodes.find(
    (n) => Math.hypot(n.x - x, n.y - y) < 20,
  );

  if (e.button === 0) {
    // Chuột trái
    if (clickedNode) {
      isDrawingEdge = clickedNode;
    } else {
      nodes.push(new Node(x, y, nodes.length));
    }
  } else if (e.button === 2) {
    // Chuột phải
    if (clickedNode) sourceNode = clickedNode;
  }
  draw();
});

canvas.addEventListener("mouseup", (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const targetNode = nodes.find((n) => Math.hypot(n.x - x, n.y - y) < 20);

  if (isDrawingEdge && targetNode && isDrawingEdge !== targetNode) {
    const weight = prompt(
      "Nhập trọng số (Cost/Delay) cho liên kết này:",
      "10",
    );
    if (weight) {
      edges.push({
        from: isDrawingEdge,
        to: targetNode,
        weight: parseInt(weight),
      });
      edges.push({
        from: targetNode,
        to: isDrawingEdge,
        weight: parseInt(weight),
      }); // Vô hướng
    }
  }
  isDrawingEdge = null;
  draw();
});

canvas.oncontextmenu = (e) => e.preventDefault();

// Thuật toán Dijkstra
async function runDijkstra() {
  if (!sourceNode) {
    alert("Vui lòng chuột phải vào một nút để chọn điểm Nguồn (Source)!");
    return;
  }

  // Reset dữ liệu trước khi chạy
  nodes.forEach((n) => {
    n.dist = Infinity;
    n.prev = null;
  });
  sourceNode.dist = 0;
  let unvisited = [...nodes];
  logDiv.innerHTML =
    "<b>Bắt đầu Dijkstra từ R" + sourceNode.id + "</b><br>";

  while (unvisited.length > 0) {
    // Chọn nút có khoảng cách nhỏ nhất
    unvisited.sort((a, b) => a.dist - b.dist);
    let u = unvisited.shift();

    if (u.dist === Infinity) break;

    logDiv.innerHTML += `> Đang xét nút <b>R${u.id}</b> (d=${u.dist})<br>`;

    // Tìm các láng giềng
    let neighbors = edges.filter((e) => e.from === u);
    for (let edge of neighbors) {
      let v = edge.to;
      let alt = u.dist + edge.weight;
      if (alt < v.dist) {
        logDiv.innerHTML += `  -- Cập nhật R${v.id}: ${v.dist} -> ${alt}<br>`;
        v.dist = alt;
        v.prev = u;
      }
    }
    draw();
    await new Promise((r) => setTimeout(r, 600)); // Hiệu ứng delay để quan sát
  }

  showRoutingTable();
}

function showRoutingTable() {
  let html = `<table><tr><th>Đích</th><th>Cost</th><th>Next Hop</th></tr>`;
  nodes.forEach((n) => {
    let nextHop = "-";
    if (n !== sourceNode && n.dist !== Infinity) {
      // Tìm Next Hop bằng cách truy ngược prev
      let curr = n;
      while (curr.prev && curr.prev !== sourceNode) {
        curr = curr.prev;
      }
      nextHop = "R" + curr.id;
    }
    html += `<tr><td>R${n.id}</td><td>${n.dist === Infinity ? "∞" : n.dist}</td><td>${n === sourceNode ? "Local" : nextHop}</td></tr>`;
  });
  html += `</table>`;
  document.getElementById("routing-table-container").innerHTML = html;
  logDiv.innerHTML += "<b>Hoàn thành!</b>";
}

function resetCanvas() {
  nodes = [];
  edges = [];
  sourceNode = null;
  logDiv.innerHTML = "Đã xóa.";
  document.getElementById("routing-table-container").innerHTML = "";
  draw();
}


draw();
