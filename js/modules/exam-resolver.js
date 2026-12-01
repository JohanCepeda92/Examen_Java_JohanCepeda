// ==========================================
// ACME SCHOOL - RESOLUCIÓN DE EXÁMENES
// ==========================================

import "../components/exam-card.js";

import {
    getExams,
    getResults,
    saveResults
} from "../utils/storage.js";
import { getExamPublicationStatus, getStudentAttemptsRemaining, prepareRandomizedExam } from "./advanced-features.js";
import { evaluateQuestion } from "./advanced-features.js";


// ==========================================
// ELEMENTOS HTML
// ==========================================

const examCatalog = document.getElementById("exam-catalog");

const availableExams = document.getElementById("available-exams");

const studentIdentification = document.getElementById("student-identification-section");

const studentForm = document.getElementById("student-form");

const examView = document.getElementById("exam-view");

const examForm = document.getElementById("exam-form");

const examQuestions = document.getElementById("exam-questions");

const examResult = document.getElementById("exam-result");

const resolverMessage = document.getElementById("resolver-message");

const examTimer = document.getElementById("exam-timer");

const timerCard = document.querySelector(".timer-card");

// Elementos del encabezado del examen
const examTitleDisplay = document.getElementById("exam-title-display");

const examDescriptionDisplay = document.getElementById("exam-description-display");

const examQuestionCount = document.getElementById("exam-question-count");

const examPassingDisplay = document.getElementById("exam-passing-display");

const examStudentName = document.getElementById("exam-student-name");

const examStudentIdentification = document.getElementById("exam-student-identification");


// ==========================================
// VARIABLES DE CONTROL
// ==========================================

let selectedExam = null;

let student = null;

let timerInterval = null;

let deadline = null;

let startTime = null;

let finished = false;


// ==========================================
// MOSTRAR MENSAJES
// ==========================================

function showMessage(message, type) {

    resolverMessage.textContent = message;

    resolverMessage.className = `resolver-message ${type}`;

}


// ==========================================
// CONSULTAR EXÁMENES DISPONIBLES
// ==========================================

function getAvailableExams() {

    const exams = getExams();

    return exams.filter(exam => {
        if (exam.status && exam.status !== "published") return false;
        if (!getExamPublicationStatus(exam.id).available) return false;

        if (!Array.isArray(exam.questions)) {
            return false;
        }

        if (exam.questions.length === 0) {
            return false;
        }

        // Comprobar que todas las preguntas estén completas
        return exam.questions.every(question => {

            if (question.type === "short-answer") return Array.isArray(question.expectedAnswers) && question.expectedAnswers.length > 0;
            if (
                !Array.isArray(question.answers) ||
                question.answers.length < 2
            ) {
                return false;
            }

            const correctAnswers = question.answers.filter(
                answer => answer.correct
            );

            return question.type === "multiple-select" ? correctAnswers.length >= 1 : correctAnswers.length === 1;

        });

    });

}


// ==========================================
// MOSTRAR CATÁLOGO DE EXÁMENES
// ==========================================

function renderAvailableExams() {

    const exams = getAvailableExams();

    availableExams.replaceChildren();

    if (exams.length === 0) {

        const message = document.createElement("p");

        message.className = "empty-exams";

        message.textContent =
            "Actualmente no hay exámenes disponibles.";

        availableExams.appendChild(message);

        return;

    }

    exams.forEach(exam => {

        const card = document.createElement("acme-exam-card");

        card.setAttribute("exam-id", String(exam.id));
        card.setAttribute("title", exam.title);
        card.setAttribute("description", exam.description);
        card.setAttribute("duration", String(exam.duration));
        card.setAttribute("passing-percentage", String(exam.passingPercentage));
        card.setAttribute("question-count", String(exam.questions.length));

        availableExams.appendChild(card);

    });

}

// ==========================================
// SELECCIONAR EXAMEN
// ==========================================

function selectExam(id) {

    const exams = getAvailableExams();

    selectedExam = exams.find(exam =>

        String(exam.id) === String(id)

    );


    if (!selectedExam) {

        showMessage("No se encontró el examen seleccionado.", "error");

        return;

    }

    const attemptStatus = getStudentAttemptsRemaining(selectedExam.id, student?.identification || "");
    if (student && !attemptStatus.allowed) {
        showMessage("Has alcanzado el máximo de intentos para este examen.", "error");
        return;
    }


    examCatalog.hidden = true;

    studentIdentification.hidden = false;

    examView.hidden = true;

    examResult.hidden = true;

    resolverMessage.textContent = "";

    studentForm.reset();

}


// ==========================================
// MOSTRAR PREGUNTAS
// ==========================================

function renderExamQuestions() {

    examQuestions.replaceChildren();


    selectedExam.questions.forEach((question, index) => {

        const card = document.createElement("article");

        card.className = "student-question-card";


        // Número y enunciado
        const number = document.createElement("span");

        number.className = "student-question-number";

        number.textContent = `PREGUNTA ${index + 1}`;


        const title = document.createElement("h3");

        title.textContent = question.text;


        // Contenedor de respuestas
        const answersList = document.createElement("div");

        answersList.className = "student-answer-list";


        if (question.type === "short-answer") {
            const input = document.createElement("input"); input.type = "text"; input.className = "short-response"; input.name = `question-${question.id}`; input.autocomplete = "off";
            const label = document.createElement("label"); label.className = "student-answer-option"; label.append(input); answersList.append(label);
        }
        (question.answers || []).forEach(answer => {

            const label = document.createElement("label");

            label.className = "student-answer-option";


            const radio = document.createElement("input");

            radio.type = question.type === "multiple-select" ? "checkbox" : "radio";

            radio.name = `question-${question.id}`;

            radio.value = String(answer.id);


            const answerText = document.createElement("span");

            answerText.textContent = answer.text;


            label.append(radio, answerText);

            answersList.appendChild(label);

        });


        card.append(number, title, answersList);

        examQuestions.appendChild(card);

    });

}


// ==========================================
// INICIAR EXAMEN
// ==========================================

function startExam() {

    if (!selectedExam || !student) {

        return;

    }


    if (!getExamPublicationStatus(selectedExam.id).available) {
        showMessage("Este examen no está disponible en este momento.", "error");
        return;
    }
    const remaining = getStudentAttemptsRemaining(selectedExam.id, student.identification);
    if (!remaining.allowed) {
        showMessage("Has alcanzado el máximo de intentos para este examen.", "error");
        return;
    }
    try {
        selectedExam = prepareRandomizedExam(selectedExam.id, {
            shuffleQuestions: Boolean(selectedExam.shuffleQuestions),
            shuffleAnswers: Boolean(selectedExam.shuffleAnswers)
        });
    } catch (error) {
        showMessage(error.message, "error");
        return;
    }

    examTitleDisplay.textContent = selectedExam.title;

    examStudentName.textContent = student.name;

    examStudentIdentification.textContent = student.identification;

    examDescriptionDisplay.textContent = selectedExam.description;

    examQuestionCount.textContent = selectedExam.questions.length;

    examPassingDisplay.textContent =
        `${selectedExam.passingPercentage}%`;


    renderExamQuestions();


    studentIdentification.hidden = true;

    examView.hidden = false;

    examCatalog.hidden = true;

    examResult.hidden = true;


    finished = false;


    // Configurar tiempo límite
    startTime = Date.now();

    deadline = startTime + selectedExam.duration * 60 * 1000;


    updateTimer();

    timerInterval = setInterval(updateTimer, 250);

}


// ==========================================
// ACTUALIZAR CRONÓMETRO
// ==========================================

function updateTimer() {

    const remainingMilliseconds = deadline - Date.now();

    const remainingSeconds = Math.max(
        0,
        Math.ceil(remainingMilliseconds / 1000)
    );


    const minutes = Math.floor(remainingSeconds / 60);

    const seconds = remainingSeconds % 60;


    examTimer.textContent =

        `${String(minutes).padStart(2, "0")}:` +
        `${String(seconds).padStart(2, "0")}`;


    // Advertencia cuando queda un minuto
    if (remainingSeconds <= 60) {

        timerCard.classList.add("warning");

    } else {

        timerCard.classList.remove("warning");

    }


    // Finalización automática
    if (remainingSeconds <= 0) {

        finishExam(true);

    }

}


// ==========================================
// CALIFICAR EXAMEN
// ==========================================

function finishExam(timeExpired = false) {

    if (finished || !selectedExam || !student) {

        return;

    }

    finished = true;

    clearInterval(timerInterval);


    const questions = selectedExam.questions;

    const totalQuestions = questions.length;


    const responses = {};
    questions.forEach(question => {
        if (question.type === "short-answer") {
            responses[String(question.id)] = examQuestions.querySelector(`.short-response[name="question-${CSS.escape(String(question.id))}"]`)?.value || "";
        } else {
            responses[String(question.id)] = Array.from(examQuestions.querySelectorAll(`input[name="question-${CSS.escape(String(question.id))}"]:checked`)).map(input => input.value);
            if (question.type !== "multiple-select") responses[String(question.id)] = responses[String(question.id)][0] || "";
        }
    });
    const graded = questions.map(question => evaluateQuestion(question, responses[String(question.id)]));
    const correctCount = graded.filter(item => item.correct).length;
    const answerDetails = graded.map((item, index) => {
        const question = questions[index];
        const selectedIds = item.selectedAnswers || (item.selectedAnswerId ? [item.selectedAnswerId] : []);
        const correctIds = item.correctAnswers || (item.correctAnswerId ? [item.correctAnswerId] : []);
        const selectedTexts = (question.answers || []).filter(a => selectedIds.includes(String(a.id))).map(a => a.text);
        const correctTexts = question.type === "short-answer" ? (question.expectedAnswers || []) : (question.answers || []).filter(a => a.correct).map(a => a.text);
        return { ...item, questionId: question.id, questionText: question.text, selectedAnswerId: selectedIds[0] || null, selectedAnswerIds: selectedIds, selectedTexts, correctTexts };
    });


    // Calcular porcentaje
    const percentage = Math.round(

        (correctCount / totalQuestions) * 100

    );


    // Determinar aprobación
    const passed = percentage >= selectedExam.passingPercentage;


    const completedAt = new Date().toISOString();


    // Crear registro del resultado
    const result = {

        id: crypto.randomUUID(),

        examId: selectedExam.id,

        examCode: selectedExam.code,

        examTitle: selectedExam.title,

        studentIdentification: student.identification,

        studentName: student.name,

        totalQuestions,

        correctAnswers: correctCount,

        percentage,

        passingPercentage: selectedExam.passingPercentage,

        status: passed ? "Aprobado" : "No aprobado",

        timeExpired,

        startedAt: new Date(startTime).toISOString(),

        completedAt,

        answers: answerDetails,
        questionsSnapshot: questions.map(question => ({ ...question, answers: (question.answers || []).map(answer => ({ ...answer })) }))

    };


    // Guardar resultado
    try {

        const results = getResults();

        results.push(result);

        saveResults(results);

    } catch (error) {

        console.error("Error al guardar resultado:", error);

        showMessage(
            "No fue posible guardar el resultado.",
            "error"
        );

    }


    // Mostrar resultado
    examView.hidden = true;

    examResult.hidden = false;


    const resultCard = document.querySelector(".result-card");

    resultCard.className = passed
        ? "result-card approved"
        : "result-card not-approved";


    document.getElementById("result-status").textContent =

        passed
            ? "¡Felicidades! Has aprobado."
            : "No has aprobado el examen.";


    document.getElementById("result-percentage").textContent =

        `${percentage}%`;


    document.getElementById("result-student").textContent =

        `Estudiante: ${student.name}`;


    let detail =

        `Respuestas correctas: ${correctCount} de ${totalQuestions}. ` +

        `Porcentaje mínimo requerido: ${selectedExam.passingPercentage}%.`;


    if (timeExpired) {

        detail += " El tiempo de la evaluación ha finalizado.";

    }


    document.getElementById("result-detail").textContent = detail;

}


// ==========================================
// VOLVER AL CATÁLOGO
// ==========================================

function returnToCatalog() {

    clearInterval(timerInterval);

    timerInterval = null;

    deadline = null;

    startTime = null;

    selectedExam = null;

    student = null;

    finished = false;


    studentForm.reset();


    examCatalog.hidden = false;

    studentIdentification.hidden = true;

    examView.hidden = true;

    examResult.hidden = true;


    resolverMessage.textContent = "";


    timerCard.classList.remove("warning");

    renderAvailableExams();

}


// ==========================================
// INICIALIZAR MÓDULO
// ==========================================

export function initializeExamResolver() {

    if (
        !examCatalog ||
        !availableExams ||
        !studentForm ||
        !examForm
    ) {

        return;

    }


    // Cargar catálogo
    renderAvailableExams();


    // Seleccionar examen mediante el evento compuesto de la tarjeta
    availableExams.addEventListener("exam-select", event => {

        const examId = event.detail?.examId;

        if (examId === undefined || examId === null) {

            return;

        }

        selectExam(examId);

    });

    // Iniciar con identificación
    studentForm.addEventListener("submit", event => {

        event.preventDefault();


        const identification = document
            .getElementById("student-identification")
            .value.trim();


        const name = document
            .getElementById("student-name")
            .value.trim();


        if (!identification || !name) {

            showMessage(
                "Debes completar tus datos para continuar.",
                "error"
            );

            return;

        }


        student = {

            identification,

            name

        };


        startExam();

    });


    // Finalizar manualmente
    examForm.addEventListener("submit", event => {

        event.preventDefault();

        finishExam(false);

    });


    // Regresar al catálogo
    document
        .getElementById("back-to-catalog")
        .addEventListener("click", returnToCatalog);


    document
        .getElementById("return-catalog")
        .addEventListener("click", returnToCatalog);

}
