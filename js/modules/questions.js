// ==========================================
// ACME SCHOOL - CONSTRUCTOR DE PREGUNTAS
// ==========================================

import {
    getExams,
    saveExams
} from "../utils/storage.js";
import { addBankQuestionToExam, deleteBankQuestion, getQuestionBank, saveExamQuestionToBank, searchQuestionBank, updateBankQuestion } from "./advanced-features.js";


// ==========================================
// ELEMENTOS HTML
// ==========================================

const questionForm = document.getElementById("question-form");

const questionIdInput = document.getElementById("question-id");

const questionTextInput = document.getElementById("question-text");

const answersContainer = document.getElementById("answers-container");

const addAnswerButton = document.getElementById("add-answer");

const questionsList = document.getElementById("questions-list");

const questionsMessage = document.getElementById("questions-message");

const formTitle = document.getElementById("question-form-title");

const submitButton = document.getElementById("submit-question");

const cancelButton = document.getElementById("cancel-question-edit");
const typeInput = document.getElementById("question-type");
const subjectInput = document.getElementById("question-subject");
const topicInput = document.getElementById("question-topic");
const difficultyInput = document.getElementById("question-difficulty");
const bankList = document.getElementById("question-bank-list");
let editingBankId = null;


// ==========================================
// IDENTIFICAR EXAMEN SELECCIONADO
// ==========================================

const examId = new URLSearchParams(window.location.search)
    .get("examId");

let selectedExam = null;


// ==========================================
// MOSTRAR MENSAJES
// ==========================================

function showMessage(message, type) {

    questionsMessage.textContent = message;

    questionsMessage.className = `questions-message ${type}`;

}


// ==========================================
// CREAR FILA DE RESPUESTA
// ==========================================

function createAnswerRow(answer = {}) {

    const answerId = answer.id || crypto.randomUUID();

    const row = document.createElement("div");

    row.className = "answer-item";


    // Selector de respuesta correcta
    const radio = document.createElement("input");

    const type = typeInput?.value || "single-choice";
    radio.type = type === "multiple-select" ? "checkbox" : "radio";

    radio.name = "correct-answer";

    radio.value = answerId;

    radio.checked = Boolean(answer.correct);

    radio.title = "Marcar como respuesta correcta";


    // Campo de texto
    const input = document.createElement("input");

    input.type = "text";

    input.className = "answer-text";

    input.placeholder = "Escribe una posible respuesta...";

    input.value = answer.text || "";
    input.readOnly = type === "true-false";

    input.required = true;


    // Botón para eliminar respuesta
    const removeButton = document.createElement("button");

    removeButton.type = "button";

    removeButton.className = "remove-answer-button";

    removeButton.textContent = "×";

    removeButton.title = "Eliminar respuesta";


    row.append(radio, input, removeButton);

    answersContainer.appendChild(row);

}


// ==========================================
// AGREGAR RESPUESTA
// ==========================================

function addAnswer() {

    createAnswerRow();

}


// ==========================================
// LIMPIAR FORMULARIO
// ==========================================

function resetQuestionForm() {

    questionForm.reset();

    questionIdInput.value = "";
    editingBankId = null;
    typeInput.value = "single-choice";
    subjectInput.value = "General";
    topicInput.value = "";
    difficultyInput.value = "medium";

    answersContainer.replaceChildren();

    // Toda pregunta debe tener al menos dos respuestas
    createAnswerRow();

    updateTypeControls();

    formTitle.textContent = "Crear pregunta";

    submitButton.textContent = "Guardar pregunta";

    cancelButton.hidden = true;

}

function updateTypeControls() {
    const type = typeInput.value;
    const answersSection = document.querySelector(".answers-section");
    const indicator = document.querySelector(".correct-indicator");
    answersSection.hidden = type === "short-answer";
    if (indicator) indicator.textContent = type === "multiple-select" ? "Marca todas las correctas" : "Marca una correcta";
    answersContainer.replaceChildren();
    if (type === "true-false") {
        createAnswerRow({ text: "Verdadero" });
        createAnswerRow({ text: "Falso" });
    } else if (type !== "short-answer") {
        createAnswerRow(); createAnswerRow();
    } else {
        const input = document.createElement("input");
        input.type = "text"; input.className = "expected-answer"; input.placeholder = "Respuesta esperada"; input.required = true;
        answersContainer.appendChild(input);
        const add = document.createElement("button"); add.type = "button"; add.className = "add-expected-answer"; add.textContent = "+ Otra respuesta válida";
        answersContainer.appendChild(add);
    }
    addAnswerButton.hidden = type === "true-false" || type === "short-answer";
}

function renderQuestionBank() {
    if (!bankList) return;
    const list = searchQuestionBank({
        search: document.getElementById("bank-search").value,
        subject: document.getElementById("bank-subject-filter").value,
        topic: document.getElementById("bank-topic-filter").value,
        difficulty: document.getElementById("bank-difficulty-filter").value
    });
    bankList.replaceChildren();
    if (!list.length) { const empty = document.createElement("p"); empty.textContent = "No hay preguntas que coincidan."; bankList.appendChild(empty); return; }
    list.forEach(q => {
        const card = document.createElement("article"); card.className = "question-card";
        const title = document.createElement("h3"); title.textContent = q.text;
        const meta = document.createElement("p"); meta.textContent = `${q.subject || "General"} · ${q.topic || "Sin tema"} · ${q.difficulty || "medium"} · ${q.type || "single-choice"}`;
        const reuse = document.createElement("button"); reuse.type = "button"; reuse.textContent = "Usar en este examen"; reuse.dataset.bankAction = "reuse"; reuse.dataset.id = q.id;
        const edit = document.createElement("button"); edit.type = "button"; edit.textContent = "Editar"; edit.dataset.bankAction = "edit"; edit.dataset.id = q.id;
        const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "Eliminar"; remove.dataset.bankAction = "delete"; remove.dataset.id = q.id;
        card.append(title, meta, reuse, edit, remove); bankList.appendChild(card);
    });
}


// ==========================================
// MOSTRAR INFORMACIÓN DEL EXAMEN
// ==========================================

function renderSelectedExam() {

    const exams = getExams();

    selectedExam = exams.find(exam =>

        String(exam.id) === String(examId)

    );


    if (!selectedExam) {

        showMessage(
            "No se encontró el examen seleccionado.",
            "error"
        );

        document.querySelector(".questions-form-section").hidden = true;

        document.querySelector(".questions-list-section").hidden = true;

        return false;

    }


    // Inicializar preguntas si no existen
    if (!Array.isArray(selectedExam.questions)) {

        selectedExam.questions = [];

        saveExams(exams);

    }


    document.getElementById("selected-exam-title").textContent =
        selectedExam.title;

    document.getElementById("selected-exam-description").textContent =
        selectedExam.description;

    document.getElementById("selected-exam-code").textContent =
        selectedExam.code;

    document.getElementById("selected-exam-duration").textContent =
        `${selectedExam.duration} minutos`;

    document.getElementById("selected-exam-passing").textContent =
        `${selectedExam.passingPercentage}%`;

    return true;

}


// ==========================================
// MOSTRAR PREGUNTAS REGISTRADAS
// ==========================================

function renderQuestions() {

    questionsList.replaceChildren();

    const questions = selectedExam.questions || [];


    if (questions.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.className = "empty-questions";

        emptyMessage.textContent =
            "Este examen todavía no tiene preguntas registradas.";

        questionsList.appendChild(emptyMessage);

        return;

    }


    questions.forEach((question, index) => {

        const card = document.createElement("article");

        card.className = "question-card";


        // Encabezado
        const header = document.createElement("div");

        header.className = "question-card-header";


        const title = document.createElement("div");


        const number = document.createElement("span");

        number.className = "question-number";

        number.textContent = `PREGUNTA ${index + 1}`;


        const heading = document.createElement("h3");

        heading.textContent = question.text;


        title.append(number, heading);

        header.appendChild(title);


        // Respuestas
        const answersList = document.createElement("div");

        answersList.className = "question-answers";


        if (question.type === "short-answer") {
            (question.expectedAnswers || []).forEach(value => {
                const answerElement = document.createElement("div");
                answerElement.className = "question-answer correct";
                answerElement.textContent = `Respuesta válida: ${value}`;
                answersList.appendChild(answerElement);
            });
        }
        (question.answers || []).forEach(answer => {

            const answerElement = document.createElement("div");

            answerElement.className = answer.correct
                ? "question-answer correct"
                : "question-answer";

            answerElement.textContent = answer.correct
                ? `✓ ${answer.text} (Correcta)`
                : `○ ${answer.text}`;

            answersList.appendChild(answerElement);

        });


        // Acciones
        const actions = document.createElement("div");

        actions.className = "question-actions";


        const editButton = document.createElement("button");

        editButton.type = "button";

        editButton.className = "action-button edit-button";

        editButton.textContent = "Editar";

        editButton.dataset.action = "edit";

        editButton.dataset.questionId = String(question.id);


        const deleteButton = document.createElement("button");

        deleteButton.type = "button";

        deleteButton.className = "action-button delete-button";

        deleteButton.textContent = "Eliminar";

        deleteButton.dataset.action = "delete";

        deleteButton.dataset.questionId = String(question.id);


        const bankButton = document.createElement("button");
        bankButton.type = "button"; bankButton.className = "action-button"; bankButton.textContent = "Guardar en banco"; bankButton.dataset.action = "bank"; bankButton.dataset.questionId = String(question.id);
        actions.append(editButton, bankButton, deleteButton);

        card.append(header, answersList, actions);

        questionsList.appendChild(card);

    });

}


// ==========================================
// GUARDAR PREGUNTA
// ==========================================

function handleQuestionSubmit(event) {

    event.preventDefault();


    const exams = getExams();

    const exam = exams.find(item =>

        String(item.id) === String(examId)

    );


    if (!exam) {

        showMessage("No se encontró el examen.", "error");

        return;

    }


    const currentId = questionIdInput.value;

    const questionText = questionTextInput.value.trim();


    const type = typeInput.value;
    // Obtener respuestas
    const answerRows = [...answersContainer.querySelectorAll(".answer-item")];


    if (type !== "short-answer" && answerRows.length < 2) {

        showMessage(
            "Cada pregunta debe tener al menos dos respuestas.",
            "error"
        );

        return;

    }


    // Validar enunciado
    if (!questionText) {

        showMessage("Debes escribir el enunciado de la pregunta.", "error");

        return;

    }


    // Obtener respuestas y verificar que estén completas
    const answers = answerRows.map(row => {

        return {

            id: row.querySelector('input[type="radio"], input[type="checkbox"]').value,

            text: row.querySelector(".answer-text").value.trim(),

            correct: row.querySelector('input[type="radio"], input[type="checkbox"]').checked

        };

    });


    if (type !== "short-answer" && answers.some(answer => !answer.text)) {

        showMessage(
            "Todas las respuestas deben tener una descripción.",
            "error"
        );

        return;

    }


    // Verificar que exista exactamente una respuesta correcta
    const correctAnswers = answers.filter(answer => answer.correct);
    if ((type === "single-choice" || type === "true-false") && correctAnswers.length !== 1) {

        showMessage(
            "Debes marcar una única respuesta como correcta.",
            "error"
        );

        return;

    }


    let expectedAnswers = [];
    if (type === "short-answer") {
        expectedAnswers = [...answersContainer.querySelectorAll(".expected-answer")].map(input => input.value.trim()).filter(Boolean);
        if (!expectedAnswers.length) { showMessage("Agrega al menos una respuesta esperada.", "error"); return; }
    }
    if (type === "multiple-select" && !correctAnswers.length) { showMessage("Marca al menos una respuesta correcta.", "error"); return; }
    const questionData = {
        id: currentId || crypto.randomUUID(), text: questionText, type,
        subject: subjectInput.value.trim() || "General", topic: topicInput.value.trim(), difficulty: difficultyInput.value,
        answers: type === "short-answer" ? [] : answers,
        expectedAnswers
    };

    if (editingBankId) {
        try {
            updateBankQuestion(editingBankId, questionData);
            editingBankId = null;
            renderQuestionBank();
            resetQuestionForm();
            showMessage("Pregunta del banco actualizada.", "success");
        } catch (error) { showMessage(error.message, "error"); }
        return;
    }


    if (!Array.isArray(exam.questions)) {

        exam.questions = [];

    }


    // Actualizar o crear pregunta
    if (currentId) {

        exam.questions = exam.questions.map(question =>

            String(question.id) === String(currentId)

                ? questionData

                : question

        );

        showMessage(
            "Pregunta actualizada correctamente.",
            "success"
        );

    } else {

        exam.questions.push(questionData);

        showMessage(
            "Pregunta registrada correctamente.",
            "success"
        );

    }



    try {

        saveExams(exams);

        selectedExam = exam;

        renderQuestions();

        resetQuestionForm();

    } catch (error) {

        console.error("Error al guardar pregunta:", error);

        showMessage(
            "No fue posible guardar la pregunta.",
            "error"
        );

    }

}


// ==========================================
// EDITAR PREGUNTA
// ==========================================

function editQuestion(id) {

    const question = selectedExam.questions.find(item =>

        String(item.id) === String(id)

    );


    if (!question) {

        showMessage("No se encontró la pregunta.", "error");

        return;

    }


    questionIdInput.value = question.id;

    questionTextInput.value = question.text;
    typeInput.value = question.type || "single-choice";
    subjectInput.value = question.subject || "General";
    topicInput.value = question.topic || "";
    difficultyInput.value = question.difficulty || "medium";
    updateTypeControls();


    // Cargar respuestas existentes
    answersContainer.replaceChildren();

    if (question.type === "short-answer") {
        answersContainer.replaceChildren();
        (question.expectedAnswers || []).forEach(value => {
            const input = document.createElement("input"); input.type = "text"; input.className = "expected-answer"; input.value = value; input.required = true; answersContainer.appendChild(input);
        });
        if (!question.expectedAnswers?.length) updateTypeControls();
        else { const add = document.createElement("button"); add.type = "button"; add.className = "add-expected-answer"; add.textContent = "+ Otra respuesta válida"; answersContainer.appendChild(add); }
    }
    (question.answers || []).forEach(answer => {

        createAnswerRow(answer);

    });


    formTitle.textContent = "Actualizar pregunta";

    submitButton.textContent = "Guardar cambios";

    cancelButton.hidden = false;


    showMessage(
        "Modificando la pregunta seleccionada.",
        "success"
    );


    questionForm.scrollIntoView({

        behavior: "smooth",

        block: "center"

    });

}


// ==========================================
// ELIMINAR PREGUNTA
// ==========================================

function deleteQuestion(id) {

    const confirmation = confirm(
        "¿Estás seguro de que deseas eliminar esta pregunta?"
    );


    if (!confirmation) {

        return;

    }


    const exams = getExams();

    const exam = exams.find(item =>

        String(item.id) === String(examId)

    );


    if (!exam) {

        showMessage("No se encontró el examen.", "error");

        return;

    }


    exam.questions = exam.questions.filter(question =>

        String(question.id) !== String(id)

    );


    saveExams(exams);

    selectedExam = exam;

    renderQuestions();

    resetQuestionForm();

    showMessage(
        "Pregunta eliminada correctamente.",
        "success"
    );

}


// ==========================================
// ACCIONES DE PREGUNTAS
// ==========================================

function handleQuestionActions(event) {

    const button = event.target.closest("button[data-action]");

    if (!button) {

        return;

    }


    const action = button.dataset.action;

    const questionId = button.dataset.questionId;


    if (action === "edit") {

        editQuestion(questionId);

    }


    if (action === "delete") {

        deleteQuestion(questionId);

    }

    if (action === "bank") {
        try { saveExamQuestionToBank(examId, questionId); renderQuestionBank(); showMessage("Pregunta guardada en el banco.", "success"); }
        catch (error) { showMessage(error.message, "error"); }
    }

}


// ==========================================
// INICIALIZAR MÓDULO
// ==========================================

export function initializeQuestionsModule() {

    if (!questionForm || !answersContainer) {

        return;

    }


    if (!renderSelectedExam()) {

        return;

    }


    resetQuestionForm();

    renderQuestions();


    addAnswerButton.addEventListener("click", addAnswer);

    questionForm.addEventListener("submit", handleQuestionSubmit);

    questionsList.addEventListener("click", handleQuestionActions);
    typeInput.addEventListener("change", updateTypeControls);
    ["bank-search", "bank-subject-filter", "bank-topic-filter", "bank-difficulty-filter"].forEach(id => {
        const input = document.getElementById(id); input.addEventListener("input", renderQuestionBank); input.addEventListener("change", renderQuestionBank);
    });
    renderQuestionBank();
    bankList.addEventListener("click", event => {
        const button = event.target.closest("button[data-bank-action]"); if (!button) return;
        const id = button.dataset.id;
        try {
            if (button.dataset.bankAction === "reuse") { addBankQuestionToExam(id, examId); const exams = getExams(); selectedExam = exams.find(x => String(x.id) === String(examId)); renderQuestions(); showMessage("Pregunta agregada al examen.", "success"); }
            if (button.dataset.bankAction === "delete" && confirm("¿Eliminar esta pregunta del banco?")) { deleteBankQuestion(id); renderQuestionBank(); }
            if (button.dataset.bankAction === "edit") {
                const q = getQuestionBank().find(item => String(item.id) === String(id)); if (!q) return;
                editingBankId = q.id; questionIdInput.value = ""; questionTextInput.value = q.text; typeInput.value = q.type || "single-choice"; subjectInput.value = q.subject || "General"; topicInput.value = q.topic || ""; difficultyInput.value = q.difficulty || "medium"; updateTypeControls();
                if (q.type === "short-answer") { answersContainer.replaceChildren(); (q.expectedAnswers || []).forEach(v => { const i=document.createElement("input"); i.type="text"; i.className="expected-answer"; i.value=v; answersContainer.appendChild(i); }); const b=document.createElement("button"); b.type="button"; b.className="add-expected-answer"; b.textContent="+ Otra respuesta válida"; answersContainer.appendChild(b); }
                else { answersContainer.replaceChildren(); (q.answers || []).forEach(a => createAnswerRow(a)); }
                formTitle.textContent = "Editar pregunta del banco"; submitButton.textContent = "Guardar cambios";
            }
        } catch (error) { showMessage(error.message, "error"); }
    });
    answersContainer.addEventListener("click", event => {
        if (event.target.classList.contains("add-expected-answer")) { const i=document.createElement("input"); i.type="text"; i.className="expected-answer"; i.placeholder="Otra respuesta válida"; answersContainer.insertBefore(i, event.target); }
    });


    // Eliminar respuestas sin permitir menos de dos
    answersContainer.addEventListener("click", event => {

        const button = event.target.closest(".remove-answer-button");

        if (!button) {

            return;

        }


        const answerRows =
            answersContainer.querySelectorAll(".answer-item");


        if (answerRows.length <= 2) {

            showMessage(
                "Cada pregunta debe tener al menos dos respuestas.",
                "error"
            );

            return;

        }


        button.closest(".answer-item").remove();

        questionsMessage.textContent = "";

    });


    cancelButton.addEventListener("click", () => {

        resetQuestionForm();

        questionsMessage.textContent = "";

    });

}
