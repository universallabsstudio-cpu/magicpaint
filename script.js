const canvas = document.getElementById('paintCanvas');
const wrapper = document.querySelector('.canvas-wrapper');

// Sirf us page par canvas code chalega jahan canvas HTML mein maujood hai (yani index.html par)
if (canvas) {
    const ctx = canvas.getContext('2d');

    // Tool States
    let isDrawing = false;
    let currentColor = '#000000';
    let currentSize = 6;

    // Memory Stacks for Undo/Redo
    let undoStack = [];
    let redoStack = [];

    // DOM Elements
    const undoBtn = document.getElementById('undoBtn');
    const redoBtn = document.getElementById('redoBtn');

    // 1. Initialize & Resize Canvas (Updated for Mobile Auto-Fit)
    function resizeCanvas() {
        if (!wrapper) return;

        // Purani drawing save karo resize se pehle (agar canvas already set hai)
        let imgData = null;
        if (canvas.width > 0 && canvas.height > 0) {
            imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        }

        // Naya size set karo wrapper ke hisaab se
        const rect = wrapper.getBoundingClientRect();
        canvas.width = rect.width;
        canvas.height = rect.height;
        
        // Fill white background for PNG export
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Purani drawing wapas paste karo
        if (imgData) {
            ctx.putImageData(imgData, 0, 0);
        } else {
            // Agar pehli baar load ho raha hai, toh initial blank state save karo
            saveState();
        }
        
        // Default brush styles wapas lagao
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
    }

    // Page load hone par aur mobile rotate/resize hone par auto-adjust karega
    window.addEventListener('load', resizeCanvas);
    window.addEventListener('resize', resizeCanvas);

    // Setup colors and size
    document.querySelectorAll('.color-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            currentColor = e.target.getAttribute('data-color');
        });
    });

    document.getElementById('brushSize').addEventListener('input', (e) => {
        currentSize = e.target.value;
    });

    // 2. Exact Mouse/Touch Pos (Updated for better touch support)
    function getMousePos(evt) {
        const rect = canvas.getBoundingClientRect();
        let clientX = evt.clientX, clientY = evt.clientY;
        
        if (evt.touches && evt.touches.length > 0) {
            clientX = evt.touches[0].clientX; 
            clientY = evt.touches[0].clientY;
        } else if (evt.changedTouches && evt.changedTouches.length > 0) {
            clientX = evt.changedTouches[0].clientX; 
            clientY = evt.changedTouches[0].clientY;
        }
        
        return {
            x: (clientX - rect.left) * (canvas.width / rect.width),
            y: (clientY - rect.top) * (canvas.height / rect.height)
        };
    }

    // 3. Drawing Logic
    function startPosition(e) { 
        e.preventDefault(); 
        isDrawing = true; 
        const pos = getMousePos(e); 
        ctx.beginPath(); 
        ctx.moveTo(pos.x, pos.y); 
        draw(e); 
    }

    function endPosition(e) { 
        if(isDrawing) {
            isDrawing = false; 
            ctx.beginPath(); 
            saveState(); // Save to memory after every stroke
        }
    }

    function draw(e) {
        if (!isDrawing) return;
        e.preventDefault();
        const pos = getMousePos(e);
        
        ctx.lineWidth = currentSize;
        ctx.strokeStyle = currentColor;
        
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
    }

    // Event Listeners for PC
    canvas.addEventListener('mousedown', startPosition);
    canvas.addEventListener('mouseup', endPosition);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseout', endPosition);
    
    // Event Listeners for Mobile (Touch)
    canvas.addEventListener('touchstart', startPosition, { passive: false });
    canvas.addEventListener('touchend', endPosition);
    canvas.addEventListener('touchmove', draw, { passive: false });

    // 4. Undo / Redo / Clear Logic
    function saveState() {
        undoStack.push(canvas.toDataURL());
        redoStack = []; // Clear redo stack when new action is taken
        updateButtonStates();
    }

    function restoreState(imgDataUrl) {
        const img = new Image();
        img.src = imgDataUrl;
        img.onload = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        };
    }

    if(undoBtn) {
        undoBtn.addEventListener('click', () => {
            if (undoStack.length > 1) {
                redoStack.push(undoStack.pop()); // Move current to redo
                restoreState(undoStack[undoStack.length - 1]); // Load previous
                updateButtonStates();
            }
        });
    }

    if(redoBtn) {
        redoBtn.addEventListener('click', () => {
            if (redoStack.length > 0) {
                const nextState = redoStack.pop();
                undoStack.push(nextState);
                restoreState(nextState);
                updateButtonStates();
            }
        });
    }

    const clearBtn = document.getElementById('clearBtn');
    if(clearBtn) {
        clearBtn.addEventListener('click', () => {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            saveState();
        });
    }

    function updateButtonStates() {
        if(undoBtn) undoBtn.disabled = undoStack.length <= 1;
        if(redoBtn) redoBtn.disabled = redoStack.length === 0;
    }

    // 5. Download Masterpiece (Blue Box Function)
    const downloadBtn = document.getElementById('downloadBtn');
    if(downloadBtn) {
        downloadBtn.addEventListener('click', () => {
            // Canvas automatically has the white background baked in
            const dataURL = canvas.toDataURL('image/png');
            
            // Create a temporary link element
            const link = document.createElement('a');
            link.download = `magic_paint_${new Date().getTime()}.png`; // Unique filename
            link.href = dataURL;
            
            // Trigger download
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        });
    }
}