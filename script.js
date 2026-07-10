
        const canvas = document.getElementById('canvas');
        const ctx = canvas.getContext('2d');

        const primaryColor = document.getElementById('primaryColor');
        const fillColor = document.getElementById('fillColor');
        const sizeRange = document.getElementById('sizeRange');
        const sizeDisplay = document.getElementById('sizeDisplay');
        const opacityRange = document.getElementById('opacityRange');
        const opacityDisplay = document.getElementById('opacityDisplay');
        const toolStatus = document.getElementById('toolStatus');

        let tool = 'pen';
        let isDrawing = false;
        let lastX = 0, lastY = 0;
        let startX = 0, startY = 0;
        let size = parseInt(sizeRange.value);
        let opacity = parseInt(opacityRange.value) / 100;
        let mainColor = primaryColor.value;
        let fillColorValue = fillColor.value;

        let history = [];
        let historyIndex = -1;
        const MAX_HISTORY = 40;

        function saveState() {
            if (historyIndex < history.length - 1) {
                history = history.slice(0, historyIndex + 1);
            }
            history.push(canvas.toDataURL());
            if (history.length > MAX_HISTORY) history.shift();
            historyIndex = history.length - 1;
        }

        function restoreState(index) {
            if (index < 0 || index >= history.length) return;
            const img = new Image();
            img.src = history[index];
            img.onload = () => {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0);
                historyIndex = index;
            };
        }

        function undo() { if (historyIndex > 0) restoreState(historyIndex - 1); }
        function redo() { if (historyIndex < history.length - 1) restoreState(historyIndex + 1); }

        (function init() {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            saveState();
        })();

        function getPos(e) {
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const scaleY = canvas.height / rect.height;

            let clientX, clientY;
            if (e.touches && e.touches.length > 0) {
                clientX = e.touches[0].clientX;
                clientY = e.touches[0].clientY;
            } else if (e.changedTouches && e.changedTouches.length > 0) {
                clientX = e.changedTouches[0].clientX;
                clientY = e.changedTouches[0].clientY;
            } else {
                clientX = e.clientX;
                clientY = e.clientY;
            }

            return {
                x: (clientX - rect.left) * scaleX,
                y: (clientY - rect.top) * scaleY
            };
        }

        function startDrawing(e) {
            e.preventDefault();
            isDrawing = true;
            const pos = getPos(e);
            lastX = pos.x;
            lastY = pos.y;
            startX = pos.x;
            startY = pos.y;

            if (tool === 'pen' || tool === 'eraser') {
                ctx.beginPath();
                ctx.arc(lastX, lastY, size / 2, 0, Math.PI * 2);
                ctx.fillStyle = tool === 'eraser' ? '#ffffff' : mainColor;
                ctx.globalAlpha = opacity;
                ctx.fill();
                ctx.globalAlpha = 1;
                saveState();
            } else if (tool === 'text') {
                const text = prompt('متن خود را وارد کنید:', 'سلام!');
                if (text) {
                    ctx.font = `${size * 2}px 'Segoe UI', 'Vazir', sans-serif`;
                    ctx.fillStyle = mainColor;
                    ctx.globalAlpha = opacity;
                    ctx.fillText(text, lastX, lastY);
                    ctx.globalAlpha = 1;
                    saveState();
                }
                isDrawing = false;
            }
        }

        function draw(e) {
            if (!isDrawing) return;
            e.preventDefault();

            const pos = getPos(e);
            const x = pos.x, y = pos.y;

            ctx.globalAlpha = opacity;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            if (tool === 'pen') {
                ctx.beginPath();
                ctx.moveTo(lastX, lastY);
                ctx.lineTo(x, y);
                ctx.strokeStyle = mainColor;
                ctx.lineWidth = size;
                ctx.stroke();
                lastX = x;
                lastY = y;
            } else if (tool === 'eraser') {
                ctx.beginPath();
                ctx.moveTo(lastX, lastY);
                ctx.lineTo(x, y);
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = size * 1.5;
                ctx.stroke();
                lastX = x;
                lastY = y;
            }

            ctx.globalAlpha = 1;
        }

        function stopDrawing(e) {
            if (!isDrawing) return;
            isDrawing = false;

            if (['line', 'rect', 'circle', 'triangle', 'star', 'fill'].includes(tool)) {
                let endX, endY;

                if (e && e.changedTouches && e.changedTouches.length > 0) {
                    const rect = canvas.getBoundingClientRect();
                    const scaleX = canvas.width / rect.width;
                    const scaleY = canvas.height / rect.height;
                    endX = (e.changedTouches[0].clientX - rect.left) * scaleX;
                    endY = (e.changedTouches[0].clientY - rect.top) * scaleY;
                } else if (e && e.clientX !== undefined) {
                    const pos = getPos(e);
                    endX = pos.x;
                    endY = pos.y;
                } else {
                    endX = lastX;
                    endY = lastY;
                }

                if (Math.abs(endX - startX) < 3 && Math.abs(endY - startY) < 3) return;

                const w = endX - startX;
                const h = endY - startY;

                ctx.globalAlpha = opacity;
                ctx.lineWidth = size;
                ctx.strokeStyle = mainColor;
                ctx.fillStyle = fillColorValue;

                switch (tool) {
                    case 'line':
                        ctx.beginPath();
                        ctx.moveTo(startX, startY);
                        ctx.lineTo(endX, endY);
                        ctx.stroke();
                        break;
                    case 'rect':
                        ctx.fillRect(startX, startY, w, h);
                        ctx.strokeRect(startX, startY, w, h);
                        break;
                    case 'circle': {
                        const radius = Math.sqrt(w * w + h * h) / 2;
                        const cx = (startX + endX) / 2;
                        const cy = (startY + endY) / 2;
                        ctx.beginPath();
                        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
                         ctx.fill();
                        ctx.stroke();
                        break;
                    }
                    case 'triangle':
                        ctx.beginPath();
                        ctx.moveTo(startX, endY);
                        ctx.lineTo((startX + endX) / 2, startY);
                        ctx.lineTo(endX, endY);
                        ctx.closePath();
                         ctx.fill();
                        ctx.stroke();
                        break;
                    case 'star': {
                        const cx = (startX + endX) / 2;
                        const cy = (startY + endY) / 2;
                        const outerR = Math.min(Math.abs(w), Math.abs(h)) / 2;
                        const innerR = outerR / 2;
                        drawStar(ctx, cx, cy, outerR, innerR, 5);
                         ctx.fill();
                        ctx.stroke();
                        break;
                    }
                    case 'fill':
                        ctx.fillStyle = fillColorValue;
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                        break;
                }

                ctx.globalAlpha = 1;
                saveState();
            } else if (tool === 'pen' || tool === 'eraser') {
                saveState();
            }

            ctx.globalAlpha = 1;
        }

        function drawStar(ctx, cx, cy, outerR, innerR, points) {
            ctx.beginPath();
            for (let i = 0; i < points * 2; i++) {
                const radius = i % 2 === 0 ? outerR : innerR;
                const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
                const x = cx + radius * Math.cos(angle);
                const y = cy + radius * Math.sin(angle);
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.closePath();
        }

        canvas.addEventListener('mousedown', startDrawing);
        canvas.addEventListener('mousemove', draw);
        canvas.addEventListener('mouseup', stopDrawing);
        canvas.addEventListener('mouseleave', (e) => { if (isDrawing) stopDrawing(e); });

        canvas.addEventListener('touchstart', startDrawing, { passive: false });
        canvas.addEventListener('touchmove', draw, { passive: false });
        canvas.addEventListener('touchend', stopDrawing, { passive: false });
        canvas.addEventListener('touchcancel', stopDrawing, { passive: false });

        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                tool = btn.dataset.tool;

                const names = {
                    pen: 'قلم', line: 'خط', rect: 'مستطیل', circle: 'دایره',
                    triangle: 'مثلث', star: 'ستاره', text: 'متن',
                    eraser: 'پاک‌کن', fill: 'رنگ‌آمیزی'
                };
                toolStatus.textContent = `ابزار: ${names[tool] || tool}`;
                canvas.style.cursor = tool === 'eraser' ? 'cell' : 'crosshair';
            });
        });

        primaryColor.addEventListener('input', e => mainColor = e.target.value);
        fillColor.addEventListener('input', e => fillColorValue = e.target.value);

        sizeRange.addEventListener('input', e => {
            size = parseInt(e.target.value);
            sizeDisplay.textContent = size;
        });

        opacityRange.addEventListener('input', e => {
            opacity = parseInt(e.target.value) / 100;
            opacityDisplay.textContent = `${parseInt(e.target.value)}%`;
        });

        document.getElementById('undoBtn').addEventListener('click', undo);
        document.getElementById('redoBtn').addEventListener('click', redo);
        document.getElementById('clearBtn').addEventListener('click', () => {
            if (confirm('همه‌ی نقاشی پاک شود؟')) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                saveState();
            }
        });

        document.getElementById('saveBtn').addEventListener('click', () => {
            const link = document.createElement('a');
            link.download = `نقاشی-${new Date().toISOString().slice(0, 10)}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();
        });

        console.log('تخته نقاشی آماده است!');