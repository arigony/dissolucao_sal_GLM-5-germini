// --- CONFIGURAÇÃO DA SIMULAÇÃO (CANVAS) ---
const canvas = document.getElementById('simulacao');
const ctx = canvas.getContext('2d');
const chartCanvas = document.getElementById('grafico');
const chartCtx = chartCanvas.getContext('2d');

let particles = [];
let waterMolecules = [];
let isDissolving = false;
let animationId;
let speedMultiplier = 2;

// Parâmetros Estéticos e Físicos
const COLORS = {
    Na: '#2B5B84', // Azul geométrico
    Cl: '#3B7A57', // Verde geométrico
    O: '#D32F2F',  // Vermelho
    H: '#E0E0E0'   // Cinza claro
};

class Ion {
    constructor(x, y, type) {
        this.baseX = x;
        this.baseY = y;
        this.x = x;
        this.y = y;
        this.type = type; // 'Na' ou 'Cl'
        this.radius = type === 'Cl' ? 14 : 10;
        this.isDissolved = false;
        this.vx = (Math.random() - 0.5) * 2;
        this.vy = (Math.random() - 0.5) * 2;
    }

    draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = COLORS[this.type];
        ctx.fill();
        ctx.closePath();
        
        // Símbolo
        ctx.fillStyle = 'white';
        ctx.font = '10px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(this.type === 'Na' ? '+' : '-', this.x, this.y);
    }

    update() {
        if (this.isDissolved) {
            this.x += this.vx * speedMultiplier;
            this.y += this.vy * speedMultiplier;

            // Bounce nas bordas
            if (this.x < this.radius || this.x > canvas.width - this.radius) this.vx *= -1;
            if (this.y < this.radius || this.y > canvas.height - this.radius) this.vy *= -1;
        } else {
            // Vibração no retículo dependente da temperatura
            this.x = this.baseX + (Math.random() - 0.5) * speedMultiplier;
            this.y = this.baseY + (Math.random() - 0.5) * speedMultiplier;
        }
    }
}

class Water {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.vx = (Math.random() - 0.5) * 4;
        this.vy = (Math.random() - 0.5) * 4;
        this.angle = Math.random() * Math.PI * 2;
        this.targetIon = null;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        // Oxigênio (centro)
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.O;
        ctx.fill();

        // Hidrogênios (ângulo ~104.5 deg)
        ctx.beginPath();
        ctx.arc(6, -4, 4, 0, Math.PI * 2);
        ctx.arc(6, 4, 4, 0, Math.PI * 2);
        ctx.fillStyle = COLORS.H;
        ctx.fill();

        ctx.restore();
    }

    update() {
        this.x += this.vx * speedMultiplier;
        this.y += this.vy * speedMultiplier;

        // Bounce
        if (this.x < 0 || this.x > canvas.width) this.vx *= -1;
        if (this.y < 0 || this.y > canvas.height) this.vy *= -1;

        // Lógica de orientação do dipolo (Interação Íon-Dipolo)
        if (isDissolving) {
            if (!this.targetIon) {
                // Encontrar íon dissolvido mais próximo
                let minDist = 100;
                for (let ion of particles) {
                    if (ion.isDissolved) {
                        let d = Math.hypot(ion.x - this.x, ion.y - this.y);
                        if (d < minDist) {
                            this.targetIon = ion;
                            minDist = d;
                        }
                    }
                }
            } else {
                // Seguir o íon e orientar o dipolo
                let dx = this.targetIon.x - this.x;
                let dy = this.targetIon.y - this.y;
                let dist = Math.hypot(dx, dy);

                if (dist < 40) {
                    // Manter na esfera de solvatação
                    this.x += dx * 0.05;
                    this.y += dy * 0.05;
                    
                    // Alinhamento termodinâmico correto:
                    // Se Na+ (cátion), Oxigênio (parte de trás da geometria desenhada) vira para o íon.
                    // Se Cl- (ânion), Hidrogênios (frente da geometria) viram para o íon.
                    let targetAngle = Math.atan2(dy, dx);
                    if (this.targetIon.type === 'Na') {
                        this.angle = targetAngle + Math.PI; 
                    } else {
                        this.angle = targetAngle; 
                    }
                } else {
                    this.targetIon = null; // Perde o alvo se afastar
                }
            }
        }
    }
}

function initSimulation() {
    particles = [];
    waterMolecules = [];
    isDissolving = false;
    
    // Gerar Retículo Cristalino (Centro do canvas)
    const startX = canvas.width / 2 - 60;
    const startY = canvas.height / 2 - 60;
    const spacing = 30;

    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
            let type = (row + col) % 2 === 0 ? 'Na' : 'Cl';
            particles.push(new Ion(startX + col * spacing, startY + row * spacing, type));
        }
    }

    // Gerar moléculas de água no bulk
    for (let i = 0; i < 80; i++) {
        waterMolecules.push(new Water());
    }
}

function drawChart() {
    chartCtx.clearRect(0, 0, chartCanvas.width, chartCanvas.height);
    let solidCount = particles.filter(p => !p.isDissolved).length;
    let aqueousCount = particles.length - solidCount;
    
    const maxVal = particles.length;
    const barWidth = 100;
    
    // Desenhar barras de forma minimalista
    chartCtx.fillStyle = '#1a1a1a';
    chartCtx.font = '14px sans-serif';
    
    // Barra Sólido
    let h1 = (solidCount / maxVal) * 150;
    chartCtx.fillStyle = '#4a4a4a';
    chartCtx.fillRect(200, 180 - h1, barWidth, h1);
    chartCtx.fillText(`Retículo: ${solidCount}`, 200, 195);
    
    // Barra Aquoso
    let h2 = (aqueousCount / maxVal) * 150;
    chartCtx.fillStyle = '#2B5B84';
    chartCtx.fillRect(500, 180 - h2, barWidth, h2);
    chartCtx.fillText(`Solvatado: ${aqueousCount}`, 500, 195);
}

function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Lógica de dissolução progressiva (da borda para o centro)
    if (isDissolving && Math.random() < 0.05 * speedMultiplier) {
        let solidParticles = particles.filter(p => !p.isDissolved);
        if (solidParticles.length > 0) {
            // Seleciona uma partícula aleatória da superfície para dissolver
            let idx = Math.floor(Math.random() * solidParticles.length);
            solidParticles[idx].isDissolved = true;
        }
    }

    waterMolecules.forEach(w => { w.update(); w.draw(); });
    particles.forEach(p => { p.update(); p.draw(); });
    
    drawChart();

    animationId = requestAnimationFrame(animate);
}

// Controles
document.getElementById('btn-dissolver').addEventListener('click', () => {
    isDissolving = true;
});

document.getElementById('btn-reset').addEventListener('click', () => {
    initSimulation();
});

document.getElementById('temp-slider').addEventListener('input', (e) => {
    speedMultiplier = parseFloat(e.target.value);
});

// Inicialização
initSimulation();
animate();

// --- SISTEMA DE QUIZ FORMATIVO ---
const quizData = [
    {
        question: "1. Termodinamicamente, por que a dissolução do NaCl em água é um processo espontâneo em temperatura ambiente?",
        options: [
            "A energia de rede é perfeitamente anulada pela energia de hidratação, tornando a entalpia zero.",
            "Embora o processo seja levemente endotérmico, o grande aumento da entropia (desordem) impulsiona a reação.",
            "As moléculas de água quebram as ligações covalentes entre o Na e o Cl de forma exotérmica."
        ],
        correct: 1,
        feedback: "Correto! A quebra do retículo consome energia, e a hidratação libera energia. O balanço entálpico (ΔH) do NaCl é levemente positivo (endotérmico), mas o fator entrópico (ΔS > 0) domina, tornando a energia livre de Gibbs (ΔG) negativa."
    },
    {
        question: "2. Observe a simulação. Como a molécula de H₂O se orienta ao redor do íon Cloreto (Cl⁻) na camada de solvatação?",
        options: [
            "O átomo de oxigênio aponta para o Cl⁻ devido à atração carga-carga.",
            "A molécula gira aleatoriamente devido à alta energia cinética da água líquida.",
            "Os átomos de hidrogênio (dipolo positivo) apontam para o Cl⁻ (ânion)."
        ],
        correct: 2,
        feedback: "Exato! Essa é a base das interações íon-dipolo. O oxigênio possui carga parcial negativa e os hidrogênios carga parcial positiva, fazendo com que orientem-se eletrostaticamente em direção ao ânion."
    }
];

const quizContainer = document.getElementById('quiz-container');
const feedbackContainer = document.getElementById('quiz-feedback');

quizData.forEach((q, index) => {
    const qBlock = document.createElement('div');
    qBlock.className = 'question-block';
    
    let html = `<h3>${q.question}</h3><div class="options">`;
    q.options.forEach((opt, i) => {
        html += `<label><input type="radio" name="q${index}" value="${i}"> ${opt}</label>`;
    });
    html += `</div>`;
    qBlock.innerHTML = html;
    quizContainer.appendChild(qBlock);
});

document.getElementById('btn-submit-quiz').addEventListener('click', () => {
    let score = 0;
    let feedbackHTML = `<h3>Análise de Desempenho</h3>`;
    
    quizData.forEach((q, index) => {
        const selected = document.querySelector(`input[name="q${index}"]:checked`);
        feedbackHTML += `<div class="feedback-item">`;
        if (selected) {
            const val = parseInt(selected.value);
            if (val === q.correct) {
                score++;
                feedbackHTML += `<p class="correct">Questão ${index + 1}: Correta.</p>`;
            } else {
                feedbackHTML += `<p class="incorrect">Questão ${index + 1}: Incorreta.</p>`;
            }
            feedbackHTML += `<p><em>Nota Formativa:</em> ${q.feedback}</p>`;
        } else {
            feedbackHTML += `<p class="incorrect">Questão ${index + 1}: Não respondida.</p>`;
        }
        feedbackHTML += `</div>`;
    });
    
    feedbackHTML = `<p><strong>Pontuação: ${score} / ${quizData.length}</strong></p>` + feedbackHTML;
    feedbackContainer.innerHTML = feedbackHTML;
    feedbackContainer.classList.remove('hidden');
});