const img = document.getElementById("popcat1");
const scoreText = document.getElementById("score");
const myScoreText = document.getElementById('my_score');
const logoutBtn = document.getElementById('logoutBtn');

// เสียงและรูปภาพ
const audio = new Audio('sounds/Oow.mp3'); 
const imgPop = 'images/Voldemort_POP.png';
const imgSmile = 'images/Voldemort_smile.png';

let score = 0;

// --- Toggle Panel Function ---
function togglePanel(panelId) {
    const panel = document.querySelector('.' + panelId);
    if (panel) {
        panel.classList.toggle('collapsed');
    }
}

// --- 1. การทำงานกับ Server (Load & Save Score) ---

// ดึงคะแนนล่าสุดเมื่อเปิดเว็บ
async function loadScore() {
    try {
        // ยิงไปที่ API /score
        const res = await fetch('/score');
        
        // [เพิ่มใหม่] เช็คว่าล็อกอินหรือยัง?
        if (res.status === 401) {
            alert("Session หมดอายุ หรือยังไม่ได้เข้าสู่ระบบ");
            window.location.href = 'login.html'; // ดีดกลับไปหน้า Login
            return;
        }

        if(res.ok) {
            const data = await res.json();
            score = data.score;
            updateDisplay(score);
        }
    } catch (err) {
        console.error("Load score error:", err);
    }
}

// ส่งคะแนนไปบันทึก (เรียกทุกครั้งที่กด)
async function sendClick() {
    try {
        // ยิงไปที่ API /api/score
        await fetch('/score', { method: 'POST' });
    } catch (err) {
        console.error("Update score error:", err);
    }
}

// --- 2. Logic เกม (กดแล้วเปลี่ยนรูป+เสียง) ---

function updateDisplay(num) {
    scoreText.innerText = num.toLocaleString(); // ใส่ลูกน้ำคั่นหลักพัน
    if(myScoreText) myScoreText.innerText = num.toLocaleString();
    
    // อัปเดตในตาราง Leaderboard (แถวที่เขียนว่า You) ถ้ามี
    const tableScore = document.getElementById("table_score");
    if(tableScore) tableScore.innerText = num.toLocaleString();
}

function pop() {
    score++;
    updateDisplay(score); // อัปเดตหน้าจอทันทีให้ลื่นไหล
    sendClick();          // ส่งข้อมูลไปหลังบ้าน
    
    // เล่นเสียง (Reset เวลาเพื่อให้กดรัวๆ ได้)
    audio.currentTime = 0;
    audio.play();
    
    // เปลี่ยนรูป
    img.src = imgPop;
}

function unpop() {
    img.src = imgSmile;
}

// รองรับทั้ง Mouse และ Touch (มือถือ)
img.addEventListener("mousedown", pop);
img.addEventListener("mouseup", unpop);

img.addEventListener("touchstart", (e) => {
    e.preventDefault(); // ป้องกันการกดซ้ำ
    pop();
});
img.addEventListener("touchend", (e) => {
    e.preventDefault();
    unpop();
});

// --- 3. ระบบ Logout ---
if(logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        if(confirm("ต้องการออกจากระบบใช่หรือไม่?")) {
            try {
                await fetch('/logout'); // เรียก API ลบ Cookie
                window.location.href = 'login.html'; // เด้งกลับหน้า Login
            } catch (err) {
                alert("Logout failed");
            }
        }
    });
}

// --- 4. [ส่วนที่เพิ่มใหม่] Real Leaderboard (ดึงข้อมูลจริงจาก DB) ---

async function loadLeaderboard() {
    try {
        const res = await fetch('/leaderboard');
        const data = await res.json();
        
        const table = document.getElementById("table");
        const topPlayersDisplay = document.getElementById("top-players-display");
        if (!table) return;

        // แสดง Top 3 Players ในหัว
        let topPlayersHTML = '';
        for (let i = 0; i < Math.min(3, data.length); i++) {
            const player = data[i];
            const rankClass = `rank-${i + 1}`;
            topPlayersHTML += `
                <div class="top-player-badge">
                    <div class="player-rank ${rankClass}">${i + 1}</div>
                    <div>
                        <div class="player-name">${player.username}</div>
                        <div class="player-score">${player.score.toLocaleString()}</div>
                    </div>
                </div>
            `;
        }
        if (topPlayersDisplay) topPlayersDisplay.innerHTML = topPlayersHTML;

        // สร้างหัวตาราง
        let html = `
            <tr class="bordered">
                <th>#</th>
                <th>House</th>
                <th>Profile</th>
                <th>Name</th>
                <th>Pop Count</th>
            </tr>
        `;

        const myName = getMyUsername(); // เอาชื่อตัวเองมาเช็ค

        data.forEach((user, index) => {
            // สร้างลิงก์ไปหน้า Profile
            const profileLink = `profile.html?user=${user.username}`;
            
            // เช็คว่าเป็นตัวเราเองหรือเปล่า (ถ้าใช่ให้ใส่ class ไฮไลท์)
            const isMe = (user.username === myName);
            
            // เพิ่ม Top 3 class
            let rowClass = "bordered";
            if (index === 0) rowClass += " top-1";
            else if (index === 1) rowClass += " top-2";
            else if (index === 2) rowClass += " top-3";
            if (isMe) rowClass += " my-row";
            
            const rowStyle = isMe && index > 2 ? "background-color: #d1e7dd;" : "";

            html += `
                <tr class="${rowClass}" style="cursor: pointer; ${rowStyle}" onclick="location.href='${profileLink}'">
                    <td>${index + 1}</td>
                    <td><img src="images/${user.house_logo}" style="width:30px; height:30px; border-radius:5px; object-fit:contain; border: 1px solid #aaa;"></td>
                    <td><img src="images/${user.img_path}" style="width:35px; height:35px; border-radius:50%; object-fit:cover; border: 1px solid #aaa;"></td>
                    <td>${user.username} ${isMe ? '(You)' : ''}</td>
                    <td style="text-align: right; font-weight: bold; color: white;">${user.score.toLocaleString()}</td>
                </tr>
            `;
        });

        table.innerHTML = html;

    } catch (err) {
        console.error("Load leaderboard error:", err);
    }
}

// House Leaderboard - แสดงการแข่งขันระหว่าง House
async function loadHouseLeaderboard() {
    try {
        const res = await fetch('/house-leaderboard');
        const data = await res.json();
        console.log("House Leaderboard Data:", data);
        
        const table = document.getElementById("house-table");
        const topHousesHeader = document.getElementById("top-houses-header");
        if (!table) {
            console.error("house-table element not found");
            return;
        }

        // แสดง Top 3 Houses ในหัว
        let topHousesHTML = '';
        for (let i = 0; i < Math.min(3, data.length); i++) {
            const house = data[i];
            const rankClass = `rank-${i + 1}`;
            topHousesHTML += `
                <div class="house-badge">
                    <img src="images/${house.house_logo}" alt="${house.name}" title="${house.name}">
                    <div class="house-badge-rank ${rankClass}">${i + 1}</div>
                </div>
            `;
        }
        if (topHousesHeader) topHousesHeader.innerHTML = topHousesHTML;

        // แสดง Podium (Top 3) เหนือตาราง
        const podiumDisplay = document.getElementById("top-houses-display");
        let podiumHTML = '';
        for (let i = 0; i < Math.min(3, data.length); i++) {
            const house = data[i];
            const rankClass = `rank-${i + 1}`;
            podiumHTML += `
                <div class="house-podium ${rankClass}">
                    <div class="podium-rank ${rankClass}">${i + 1}</div>
                    <img src="images/${house.house_logo}" alt="${house.name}">
                    <div class="house-name ${rankClass}">${house.name}</div>
                    <div class="house-score">${(house.total_score || 0).toLocaleString()} pts</div>
                </div>
            `;
        }
        if (podiumDisplay) podiumDisplay.innerHTML = podiumHTML;

        // สร้างหัวตาราง
        let html = `
            <tr class="bordered">
                <th>#</th>
                <th>House</th>
                <th>Members</th>
                <th>Total Pop Count</th>
            </tr>
        `;

        // แสดง House Leaderboard
        data.forEach((house, index) => {
            // เพิ่ม Top 3 class
            let rowClass = "bordered";
            if (index === 0) rowClass += " top-1";
            else if (index === 1) rowClass += " top-2";
            else if (index === 2) rowClass += " top-3";

            html += `
                <tr class="${rowClass}" style="cursor: default;">
                    <td><strong>${index + 1}</strong></td>
                    <td><img src="images/${house.house_logo}" style="width:30px; height:30px; border-radius:5px; object-fit:contain; border: 1px solid #aaa;"> <strong>${house.name}</strong></td>
                    <td>${house.member_count || 0}</td>
                    <td style="text-align: right; font-weight: bold; color: white;">${(house.total_score || 0).toLocaleString()}</td>
                </tr>
            `;
        });

        table.innerHTML = html;

    } catch (err) {
        console.error("Load house leaderboard error:", err);
    }
}

// ฟังก์ชันช่วยดึงชื่อตัวเองจาก Cookie (เพื่อเอามาเช็คว่าแถวไหนคือเรา)
function getMyUsername() {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; username=`);
    if (parts.length === 2) return parts.pop().split(';').shift();
    return null;
}

// --- เริ่มต้นทำงาน ---
loadScore();           // โหลดคะแนนตัวเอง
loadLeaderboard();     // โหลดตารางอันดับ (Individual)
loadHouseLeaderboard(); // โหลด House Leaderboard

// ตั้งเวลาให้รีเฟรช Leaderboard ทุกๆ x วินาที (เพื่อให้เห็นคะแนนคนอื่นขยับ)
setInterval(loadLeaderboard, 1000);
setInterval(loadHouseLeaderboard, 1000);