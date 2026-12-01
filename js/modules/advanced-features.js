// ============================================================
// ACME SCHOOL - FUNCIONALIDADES AVANZADAS
// ============================================================

import {
    getExams,
    saveExams,
    getResults,
    saveResults
} from "../utils/storage.js";


// ============================================================
// CONFIGURACIÓN GENERAL
// ============================================================

const QUESTION_BANK_KEY = "acme_question_bank";
const RESULTS_ROOT_ID = "acme-advanced-results";


// ============================================================
// FUNCIONES AUXILIARES
// ============================================================

// Generar identificadores únicos
function createId() {

    if (globalThis.crypto?.randomUUID) {
        return crypto.randomUUID();
    }

    return `acme-${Date.now()}-${Math.random().toString(16).slice(2)}`;

}


// Crear una copia independiente de los datos
function cloneData(value) {

    if (typeof structuredClone === "function") {
        return structuredClone(value);
    }

    return JSON.parse(JSON.stringify(value));

}


// Normalizar textos para facilitar búsquedas
function normalizeText(value) {

    return String(value ?? "")
        .trim()
        .toLocaleLowerCase("es-CO");

}


// Leer arreglos almacenados en LocalStorage
function readLocalArray(key) {

    try {

        const raw = localStorage.getItem(key);

        if (!raw) {
            return [];
        }

        const parsed = JSON.parse(raw);

        return Array.isArray(parsed) ? parsed : [];

    } catch (error) {

        console.error(`No fue posible leer ${key}:`, error);

        return [];

    }

}


// Guardar arreglos en LocalStorage
function writeLocalArray(key, value) {

    if (!Array.isArray(value)) {

        throw new TypeError(
            `El valor de ${key} debe ser un arreglo.`
        );

    }

    localStorage.setItem(
        key,
        JSON.stringify(value)
    );

}


// Formatear fechas
function formatLocalDate(value) {

    if (!value) {
        return "";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "";
    }

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


// Comprobar si una fecha está dentro de un rango
function dateIsBetween(value, from, to) {

    const timestamp = new Date(value).getTime();

    if (!Number.isFinite(timestamp)) {
        return false;
    }

    if (from) {

        const start = new Date(
            `${from}T00:00:00`
        ).getTime();

        if (timestamp < start) {
            return false;
        }

    }

    if (to) {

        const end = new Date(
            `${to}T23:59:59.999`
        ).getTime();

        if (timestamp > end) {
            return false;
        }

    }

    return true;

}


// Mezclar los elementos de un arreglo aleatoriamente
function shuffleArray(items) {

    const result = [...items];

    for (
        let index = result.length - 1;
        index > 0;
        index--
    ) {

        const randomIndex = Math.floor(
            Math.random() * (index + 1)
        );

        [
            result[index],
            result[randomIndex]
        ] = [
            result[randomIndex],
            result[index]
        ];

    }

    return result;

}


// ============================================================
// 1. HISTORIAL, BÚSQUEDA Y FILTROS DE RESULTADOS
// ============================================================


// Filtrar resultados por estudiante, examen, estado,
// fechas y calificación.

export function filterResults(filters = {}) {

    const {
        search = "",
        examId = "",
        status = "",
        from = "",
        to = "",
        minScore = null,
        maxScore = null
    } = filters;


    return getResults()

        .filter(result => {

            const searchable = normalizeText(

                `${result.studentName ?? ""} 
                ${result.studentIdentification ?? ""} 
                ${result.examTitle ?? ""} 
                ${result.examCode ?? ""}`

            );


            // Buscar estudiante o examen
            if (
                search &&
                !searchable.includes(normalizeText(search))
            ) {

                return false;

            }


            // Filtrar por examen
            if (
                examId &&
                String(result.examId) !== String(examId)
            ) {

                return false;

            }


            // Filtrar por estado
            if (
                status &&
                result.status !== status
            ) {

                return false;

            }


            // Filtrar por fechas
            if (
                (from || to) &&
                !dateIsBetween(result.completedAt, from, to)
            ) {

                return false;

            }


            // Calificación mínima
            if (
                minScore !== null &&
                minScore !== "" &&
                Number(result.percentage) < Number(minScore)
            ) {

                return false;

            }


            // Calificación máxima
            if (
                maxScore !== null &&
                maxScore !== "" &&
                Number(result.percentage) > Number(maxScore)
            ) {

                return false;

            }


            return true;

        })

        // Ordenar del resultado más reciente al más antiguo
        .sort((a, b) => {

            return new Date(b.completedAt) -
                   new Date(a.completedAt);

        });

}


// Consultar un resultado por su identificador
export function getResultById(resultId) {

    return getResults().find(result =>

        String(result.id) === String(resultId)

    ) ?? null;

}


// Consultar el historial de un estudiante
export function getResultsByStudent(identification) {

    const target = String(
        identification ?? ""
    ).trim();


    return getResults()

        .filter(result =>

            String(result.studentIdentification) === target

        )

        .sort((a, b) =>

            new Date(b.completedAt) -
            new Date(a.completedAt)

        );

}


// Consultar los resultados de un examen
export function getResultsByExam(examId) {

    return getResults()

        .filter(result =>

            String(result.examId) === String(examId)

        )

        .sort((a, b) =>

            new Date(b.completedAt) -
            new Date(a.completedAt)

        );

}


// ============================================================
// 2. ESTADÍSTICAS Y REPORTES ACADÉMICOS
// ============================================================


// Calcular estadísticas generales
export function getAcademicAnalytics(results = getResults()) {

    const total = results.length;


    const approved = results.filter(result =>

        result.status === "Aprobado"

    ).length;


    const failed = total - approved;


    const scores = results

        .map(result => Number(result.percentage))

        .filter(score => Number.isFinite(score));


    const average = scores.length

        ? Math.round(

            scores.reduce(
                (sum, score) => sum + score,
                0
            ) / scores.length

        )

        : 0;


    return {

        totalEvaluations: total,

        approved,

        failed,

        approvalRate: total

            ? Math.round((approved / total) * 100)

            : 0,

        averageScore: average,

        highestScore: scores.length

            ? Math.max(...scores)

            : 0,

        lowestScore: scores.length

            ? Math.min(...scores)

            : 0

    };

}


// Obtener estadísticas de un examen específico
export function getExamAnalytics(examId) {

    const exam = getExams().find(item =>

        String(item.id) === String(examId)

    );


    const results = getResultsByExam(examId);


    const analytics = getAcademicAnalytics(results);


    return {

        examId,

        examTitle:
            exam?.title ??
            results[0]?.examTitle ??
            "Examen eliminado",

        ...analytics

    };

}


// Obtener rendimiento de un estudiante
export function getStudentPerformance(identification) {

    const results = getResultsByStudent(identification);


    const analytics = getAcademicAnalytics(results);


    const latest = results[0] ?? null;


    return {

        identification: String(identification ?? ""),

        studentName: latest?.studentName ?? "",

        attempts: results.length,

        ...analytics,

        history: results

    };

}


// Obtener estadísticas de todos los exámenes
export function getAllExamAnalytics() {

    const exams = getExams();

    const results = getResults();


    return exams.map(exam => {

        const examResults = results.filter(result =>

            String(result.examId) === String(exam.id)

        );


        return {

            examId: exam.id,

            examCode: exam.code,

            examTitle: exam.title,

            ...getAcademicAnalytics(examResults)

        };

    });

}

// ============================================================
// 3. EXPORTACIÓN DE RESULTADOS A EXCEL (CSV)
// ============================================================

// Proteger los datos para evitar que Excel interprete
// determinados textos como fórmulas.
function sanitizeCSVValue(value) {

    let text = String(value ?? "");

    if (/^[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;

}


// Convertir una lista de objetos en contenido CSV.
function convertToCSV(rows) {

    if (!rows.length) {
        return "";
    }

    const headers = Object.keys(rows[0]);

    const headerRow = headers
        .map(sanitizeCSVValue)
        .join(",");

    const dataRows = rows.map(row => {

        return headers
            .map(header => sanitizeCSVValue(row[header]))
            .join(",");

    });

    return [headerRow, ...dataRows].join("\r\n");

}


// Descargar un archivo desde el navegador.
function downloadFile(content, filename, type) {

    const blob = new Blob(
        [content],
        { type }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);

    link.click();

    link.remove();

    URL.revokeObjectURL(url);

}


// Exportar los resultados aplicando los filtros existentes.
export function exportResultsCSV(filters = {}) {

    const results = filterResults(filters);


    if (!results.length) {

        throw new Error(
            "No hay resultados disponibles para exportar."
        );

    }


    const rows = results.map(result => ({

        Estudiante: result.studentName,

        Identificacion: result.studentIdentification,

        Examen: result.examTitle,

        Codigo: result.examCode,

        Calificacion: result.percentage,

        PorcentajeAprobacion: result.passingPercentage,

        RespuestasCorrectas: result.correctAnswers,

        TotalPreguntas: result.totalQuestions,

        Estado: result.status,

        TiempoAgotado: result.timeExpired ? "Sí" : "No",

        FechaInicio: result.startedAt,

        FechaFinalizacion: result.completedAt

    }));


    const csv = "\uFEFF" + convertToCSV(rows);

    const filename =
        `acme-resultados-${formatLocalDate(new Date())}.csv`;


    downloadFile(
        csv,
        filename,
        "text/csv;charset=utf-8;"
    );

    return results.length;

}


// Exportar un solo estudiante.
export function exportStudentResultsCSV(identification) {

    return exportResultsCSV({

        search: identification

    });

}


// ============================================================
// 4. COPIAS DE SEGURIDAD Y RESTAURACIÓN
// ============================================================

// Crear respaldo de la información académica.
// Por seguridad, no incluye usuarios ni contraseñas.
// Tampoco incluye la sesión activa.

export function createAcademicBackup() {

    const backup = {

        application: "Acme School",

        version: 1,

        exportedAt: new Date().toISOString(),

        exams: getExams(),

        results: getResults(),

        questionBank: readLocalArray(QUESTION_BANK_KEY)

    };


    return backup;

}


// Descargar respaldo en formato JSON.
export function downloadAcademicBackup() {

    const backup = createAcademicBackup();

    const filename =
        `acme-backup-${formatLocalDate(new Date())}.json`;


    downloadFile(

        JSON.stringify(backup, null, 4),

        filename,

        "application/json;charset=utf-8"

    );


    return backup;

}


// Validar estructura de un respaldo.
export function validateAcademicBackup(backup) {

    if (!backup || typeof backup !== "object") {
        return false;
    }

    if (backup.application !== "Acme School") {
        return false;
    }

    if (
        !Array.isArray(backup.exams) ||
        !Array.isArray(backup.results) ||
        !Array.isArray(backup.questionBank)
    ) {

        return false;

    }

    return true;

}


// Restaurar información académica desde un respaldo.
// IMPORTANTE: replace = true reemplaza los datos actuales.

export function restoreAcademicBackup(
    backup,
    { replace = true } = {}
) {

    if (!validateAcademicBackup(backup)) {

        throw new Error(
            "El archivo de respaldo no tiene una estructura válida."
        );

    }


    const currentExams = getExams();

    const currentResults = getResults();

    const currentBank = readLocalArray(QUESTION_BANK_KEY);


    let exams;
    let results;
    let questionBank;


    if (replace) {

        exams = cloneData(backup.exams);

        results = cloneData(backup.results);

        questionBank = cloneData(backup.questionBank);

    } else {

        // Combinar registros evitando duplicados por identificador.

        exams = mergeById(
            currentExams,
            backup.exams
        );

        results = mergeById(
            currentResults,
            backup.results
        );

        questionBank = mergeById(
            currentBank,
            backup.questionBank
        );

    }


    // Guardar la información restaurada.
    saveExams(exams);

    saveResults(results);

    writeLocalArray(
        QUESTION_BANK_KEY,
        questionBank
    );


    return {

        success: true,

        exams: exams.length,

        results: results.length,

        questions: questionBank.length

    };

}


// Combinar arreglos evitando duplicados.
function mergeById(current, incoming) {

    const map = new Map();


    current.forEach(item => {

        map.set(String(item.id), item);

    });


    incoming.forEach(item => {

        map.set(String(item.id), item);

    });


    return Array.from(map.values());

}


// Leer un archivo JSON seleccionado por el usuario.
export function readBackupFile(file) {

    return new Promise((resolve, reject) => {

        if (!file) {

            reject(
                new Error("No se seleccionó ningún archivo.")
            );

            return;

        }


        const reader = new FileReader();


        reader.onload = () => {

            try {

                const backup = JSON.parse(reader.result);

                if (!validateAcademicBackup(backup)) {

                    reject(
                        new Error("El respaldo no es válido.")
                    );

                    return;

                }

                resolve(backup);

            } catch (error) {

                reject(
                    new Error("No se pudo interpretar el archivo JSON.")
                );

            }

        };


        reader.onerror = () => {

            reject(
                new Error("Error al leer el archivo.")
            );

        };


        reader.readAsText(file);

    });

}


// ============================================================
// 5. PROGRAMACIÓN Y PUBLICACIÓN DE EXÁMENES
// ============================================================

// Los exámenes existentes se consideran publicados
// cuando todavía no tienen un estado definido.

export function getExamPublicationStatus(examId, now = new Date()) {

    const exam = getExams().find(item =>

        String(item.id) === String(examId)

    );


    if (!exam) {

        return {

            available: false,

            reason: "Examen no encontrado."

        };

    }


    const status = exam.status ?? "published";


    if (status === "draft") {

        return {

            available: false,

            reason: "El examen está en borrador."

        };

    }


    if (status === "closed") {

        return {

            available: false,

            reason: "El examen está cerrado."

        };

    }


    const currentDate = new Date(now);


    if (exam.availableFrom) {

        const openingDate = new Date(exam.availableFrom);

        if (
            !Number.isNaN(openingDate.getTime()) &&
            currentDate < openingDate
        ) {

            return {

                available: false,

                reason: "El examen todavía no está disponible."

            };

        }

    }


    if (exam.availableUntil) {

        const closingDate = new Date(exam.availableUntil);

        if (
            !Number.isNaN(closingDate.getTime()) &&
            currentDate > closingDate
        ) {

            return {

                available: false,

                reason: "El plazo para presentar el examen ha finalizado."

            };

        }

    }


    return {

        available: true,

        reason: "El examen está disponible."

    };

}


// Configurar fechas, estado y límite de intentos.
export function configureExamPublication(examId, configuration = {}) {

    const exams = getExams();

    const index = exams.findIndex(exam =>

        String(exam.id) === String(examId)

    );


    if (index === -1) {

        throw new Error("No se encontró el examen.");

    }


    const {

        status = exams[index].status ?? "published",

        availableFrom = exams[index].availableFrom ?? null,

        availableUntil = exams[index].availableUntil ?? null,

        maxAttempts = exams[index].maxAttempts ?? null

    } = configuration;


    const allowedStatuses = [
        "draft",
        "published",
        "closed"
    ];


    if (!allowedStatuses.includes(status)) {

        throw new Error(
            "El estado del examen no es válido."
        );

    }


    if (availableFrom && availableUntil) {

        const start = new Date(availableFrom);

        const end = new Date(availableUntil);


        if (
            Number.isNaN(start.getTime()) ||
            Number.isNaN(end.getTime()) ||
            start >= end
        ) {

            throw new Error(
                "La fecha de cierre debe ser posterior a la fecha de apertura."
            );

        }

    }


    if (
        maxAttempts !== null &&
        (
            !Number.isInteger(Number(maxAttempts)) ||
            Number(maxAttempts) < 1
        )
    ) {

        throw new Error(
            "El límite de intentos debe ser un número entero mayor que cero."
        );

    }


    exams[index] = {

        ...exams[index],

        status,

        availableFrom: availableFrom || null,

        availableUntil: availableUntil || null,

        maxAttempts:
            maxAttempts === null
                ? null
                : Number(maxAttempts)

    };


    saveExams(exams);


    return exams[index];

}


// Publicar un examen.
export function publishExam(examId) {

    return configureExamPublication(examId, {

        status: "published"

    });

}


// Enviar un examen a borrador.
export function setExamAsDraft(examId) {

    return configureExamPublication(examId, {

        status: "draft"

    });

}


// Cerrar un examen.
export function closeExam(examId) {

    return configureExamPublication(examId, {

        status: "closed"

    });

}


// ============================================================
// 6. CONTROL DE INTENTOS POR ESTUDIANTE
// ============================================================

// Contar cuántas veces un estudiante ha presentado un examen.
export function countStudentAttempts(examId, identification) {

    return getResults().filter(result =>

        String(result.examId) === String(examId) &&

        String(result.studentIdentification) ===
        String(identification)

    ).length;

}


// Consultar cuántos intentos le quedan al estudiante.
export function getStudentAttemptsRemaining(
    examId,
    identification
) {

    const exam = getExams().find(item =>

        String(item.id) === String(examId)

    );


    if (!exam) {

        return {

            allowed: false,

            remaining: 0,

            reason: "Examen no encontrado."

        };

    }


    const maximum = exam.maxAttempts ?? null;


    if (maximum === null) {

        return {

            allowed: true,

            remaining: null,

            reason: "Intentos ilimitados."

        };

    }


    const used = countStudentAttempts(
        examId,
        identification
    );


    const remaining = Math.max(
        0,
        maximum - used
    );


    return {

        allowed: remaining > 0,

        remaining,

        used,

        maximum,

        reason: remaining > 0

            ? "El estudiante puede presentar el examen."

            : "El estudiante alcanzó el límite de intentos."

    };

}


// Comprobar si un estudiante puede comenzar un examen.
export function canStudentTakeExam(
    examId,
    identification,
    now = new Date()
) {

    const publication = getExamPublicationStatus(
        examId,
        now
    );


    if (!publication.available) {

        return {

            allowed: false,

            reason: publication.reason

        };

    }


    const attempts = getStudentAttemptsRemaining(
        examId,
        identification
    );


    if (!attempts.allowed) {

        return {

            allowed: false,

            reason: attempts.reason,

            attempts

        };

    }


    return {

        allowed: true,

        reason: "El estudiante puede presentar el examen.",

        attempts

    };

}


// ============================================================
// FIN DE LA PARTE 2
// ============================================================

// ============================================================
// 7. BANCO GENERAL DE PREGUNTAS
// ============================================================

// Obtener todas las preguntas del banco.
export function getQuestionBank() {

    return readLocalArray(QUESTION_BANK_KEY);

}


// Guardar el banco completo.
export function saveQuestionBank(questions) {

    writeLocalArray(
        QUESTION_BANK_KEY,
        questions
    );

    return questions;

}


// Validar una pregunta antes de guardarla.
export function validateBankQuestion(question) {

    if (!question || typeof question !== "object") {

        return {
            valid: false,
            message: "La pregunta no es válida."
        };

    }


    if (!question.text?.trim()) {

        return {
            valid: false,
            message: "El enunciado es obligatorio."
        };

    }


    const type = question.type ?? "single-choice";


    // Preguntas de respuesta corta
    if (type === "short-answer") {

        const expectedAnswers = question.expectedAnswers;

        if (
            !Array.isArray(expectedAnswers) ||
            expectedAnswers.length === 0 ||
            expectedAnswers.every(answer => !String(answer).trim())
        ) {

            return {
                valid: false,
                message: "Debes configurar al menos una respuesta esperada."
            };

        }


        return {
            valid: true,
            message: "Pregunta válida."
        };

    }


    // Preguntas con opciones
    if (!Array.isArray(question.answers) || question.answers.length < 2) {

        return {
            valid: false,
            message: "Debes registrar al menos dos respuestas."
        };

    }


    if (
        question.answers.some(answer =>
            !answer.text?.trim()
        )
    ) {

        return {
            valid: false,
            message: "Todas las opciones deben tener un texto."
        };

    }


    const correctAnswers = question.answers.filter(
        answer => answer.correct
    );


    // Selección única y verdadero/falso
    if (
        type === "single-choice" ||
        type === "true-false"
    ) {

        if (correctAnswers.length !== 1) {

            return {
                valid: false,
                message: "Debe existir exactamente una respuesta correcta."
            };

        }

    }


    // Selección múltiple con varias respuestas correctas
    if (type === "multiple-select") {

        if (correctAnswers.length < 1) {

            return {
                valid: false,
                message: "Debes marcar al menos una respuesta correcta."
            };

        }

    }


    return {
        valid: true,
        message: "Pregunta válida."
    };

}


// Registrar una pregunta nueva en el banco.
export function createBankQuestion(data = {}) {

    const question = {

        id: createId(),

        text: String(data.text ?? "").trim(),

        type: data.type ?? "single-choice",

        subject: data.subject ?? "General",

        topic: data.topic ?? "",

        difficulty: data.difficulty ?? "medium",

        answers: Array.isArray(data.answers)

            ? cloneData(data.answers)

            : [],

        expectedAnswers: Array.isArray(data.expectedAnswers)

            ? cloneData(data.expectedAnswers)

            : [],

        createdAt: new Date().toISOString()

    };


    const validation = validateBankQuestion(question);


    if (!validation.valid) {

        throw new Error(validation.message);

    }


    // Generar IDs independientes para las respuestas.
    question.answers = question.answers.map(answer => ({

        id: createId(),

        text: String(answer.text).trim(),

        correct: Boolean(answer.correct)

    }));


    const bank = getQuestionBank();

    bank.push(question);

    saveQuestionBank(bank);


    return question;

}


// Copiar una pregunta que ya existe en un examen al banco.
export function saveExamQuestionToBank(
    examId,
    questionId,
    metadata = {}
) {

    const exam = getExams().find(item =>

        String(item.id) === String(examId)

    );


    if (!exam) {

        throw new Error("No se encontró el examen.");

    }


    const question = (exam.questions ?? []).find(item =>

        String(item.id) === String(questionId)

    );


    if (!question) {

        throw new Error("No se encontró la pregunta.");

    }


    return createBankQuestion({

        ...cloneData(question),

        ...metadata,

        type: metadata.type ?? question.type ?? "single-choice"

    });

}


// Consultar preguntas mediante filtros.
export function searchQuestionBank(filters = {}) {

    const {

        search = "",

        subject = "",

        topic = "",

        difficulty = "",

        type = ""

    } = filters;


    return getQuestionBank().filter(question => {

        const searchText = normalizeText(

            `${question.text} ${question.subject} ${question.topic}`

        );


        if (
            search &&
            !searchText.includes(normalizeText(search))
        ) {

            return false;

        }


        if (
            subject &&
            normalizeText(question.subject) !== normalizeText(subject)
        ) {

            return false;

        }


        if (
            topic &&
            normalizeText(question.topic) !== normalizeText(topic)
        ) {

            return false;

        }


        if (
            difficulty &&
            question.difficulty !== difficulty
        ) {

            return false;

        }


        if (
            type &&
            question.type !== type
        ) {

            return false;

        }


        return true;

    });

}


// Editar una pregunta del banco.
export function updateBankQuestion(questionId, updates = {}) {

    const bank = getQuestionBank();

    const index = bank.findIndex(question =>

        String(question.id) === String(questionId)

    );


    if (index === -1) {

        throw new Error("No se encontró la pregunta.");

    }


    const updatedQuestion = {

        ...bank[index],

        ...cloneData(updates),

        id: bank[index].id,

        updatedAt: new Date().toISOString()

    };


    const validation = validateBankQuestion(updatedQuestion);


    if (!validation.valid) {

        throw new Error(validation.message);

    }


    if (Array.isArray(updatedQuestion.answers)) {

        updatedQuestion.answers = updatedQuestion.answers.map(answer => ({

            ...answer,

            id: answer.id || createId()

        }));

    }


    bank[index] = updatedQuestion;

    saveQuestionBank(bank);


    return updatedQuestion;

}


// Eliminar una pregunta del banco.
export function deleteBankQuestion(questionId) {

    const bank = getQuestionBank();

    const updatedBank = bank.filter(question =>

        String(question.id) !== String(questionId)

    );


    if (updatedBank.length === bank.length) {

        return false;

    }


    saveQuestionBank(updatedBank);

    return true;

}


// Agregar una pregunta del banco a un examen.
export function addBankQuestionToExam(bankQuestionId, examId) {

    const bank = getQuestionBank();

    const question = bank.find(item =>

        String(item.id) === String(bankQuestionId)

    );


    if (!question) {

        throw new Error("No se encontró la pregunta en el banco.");

    }


    const exams = getExams();

    const exam = exams.find(item =>

        String(item.id) === String(examId)

    );


    if (!exam) {

        throw new Error("No se encontró el examen.");

    }


    // El constructor actual y el módulo de resolución
    // trabajan con preguntas de selección única.
    // Verdadero/falso también puede representarse con dos opciones.

    if (
        !["single-choice", "true-false", "multiple-select", "short-answer"].includes(question.type ?? "single-choice")
    ) {

        throw new Error(
            "Este tipo de pregunta requiere adaptar primero el módulo de resolución."
        );

    }


    const newQuestion = {

        id: createId(),

        text: question.text,

        type: question.type ?? "single-choice",

        subject: question.subject ?? "General",

        topic: question.topic ?? "",

        difficulty: question.difficulty ?? "medium",

        answers: (question.answers ?? []).map(answer => ({

            id: createId(),

            text: answer.text,

            correct: Boolean(answer.correct)

        })),

        expectedAnswers: cloneData(question.expectedAnswers ?? [])

    };


    if (!Array.isArray(exam.questions)) {

        exam.questions = [];

    }


    exam.questions.push(newQuestion);


    saveExams(exams);


    return newQuestion;

}


// Consultar preguntas disponibles para reutilizar.
export function getReusableQuestions() {

    return getQuestionBank().map(question => ({

        id: question.id,

        text: question.text,

        subject: question.subject,

        topic: question.topic,

        difficulty: question.difficulty,

        type: question.type

    }));

}


// ============================================================
// 8. ALEATORIZACIÓN DE PREGUNTAS Y RESPUESTAS
// ============================================================

// Preparar una versión aleatoria del examen para un estudiante.
//
// IMPORTANTE:
// Esta función devuelve una copia temporal.
// No modifica ni guarda el examen original.

export function prepareRandomizedExam(
    examId,
    options = {}
) {

    const {

        shuffleQuestions = true,

        shuffleAnswers = true,

        questionCount = null

    } = options;


    const originalExam = getExams().find(exam =>

        String(exam.id) === String(examId)

    );


    if (!originalExam) {

        throw new Error("No se encontró el examen.");

    }


    const examCopy = cloneData(originalExam);


    if (
        !Array.isArray(examCopy.questions) ||
        examCopy.questions.length === 0
    ) {

        throw new Error(
            "El examen no tiene preguntas registradas."
        );

    }


    let questions = [...examCopy.questions];


    // Seleccionar una cantidad aleatoria de preguntas.
    if (questionCount !== null) {

        const amount = Number(questionCount);


        if (
            !Number.isInteger(amount) ||
            amount < 1 ||
            amount > questions.length
        ) {

            throw new Error(
                "La cantidad de preguntas solicitada no es válida."
            );

        }


        questions = shuffleArray(questions).slice(0, amount);

    }


    // Mezclar el orden de las preguntas.
    if (shuffleQuestions) {

        questions = shuffleArray(questions);

    }


    // Mezclar respuestas de cada pregunta.
    if (shuffleAnswers) {

        questions = questions.map(question => ({

            ...question,

            answers: shuffleArray(question.answers ?? [])

        }));

    }


    examCopy.questions = questions;


    return examCopy;

}


// Consultar una vista aleatoria sin guardar cambios.
export function previewRandomizedExam(examId, options = {}) {

    const exam = prepareRandomizedExam(examId, options);


    return {

        examId: exam.id,

        title: exam.title,

        totalQuestions: exam.questions.length,

        questions: exam.questions

    };

}


// Obtener preguntas seleccionadas aleatoriamente.
export function getRandomQuestions(examId, amount) {

    const exam = prepareRandomizedExam(examId, {

        shuffleQuestions: true,

        shuffleAnswers: false,

        questionCount: amount

    });


    return exam.questions;

}


// ============================================================
// 9. DUPLICACIÓN DE EXÁMENES
// ============================================================


// Generar un código de examen que no esté registrado.
function generateUniqueExamCode(baseCode, exams) {

    const normalizedBase = String(baseCode || "ACME-COPY")
        .trim()
        .toUpperCase();


    let candidate = normalizedBase;

    let counter = 2;


    const codeExists = code => exams.some(exam =>

        normalizeText(exam.code) === normalizeText(code)

    );


    while (codeExists(candidate)) {

        candidate = `${normalizedBase}-${counter}`;

        counter++;

    }


    return candidate;

}


// Duplicar un examen existente.
export function duplicateExam(examId, options = {}) {

    const exams = getExams();

    const original = exams.find(exam =>

        String(exam.id) === String(examId)

    );


    if (!original) {

        throw new Error("No se encontró el examen original.");

    }


    const {

        title = `${original.title} (Copia)`,

        code = `${original.code}-COPY`,

        status = "draft"

    } = options;


    // Copiar toda la estructura del examen.
    const copy = cloneData(original);


    copy.id = createId();

    copy.title = String(title).trim();

    copy.code = generateUniqueExamCode(code, exams);


    // Generar nuevos identificadores para preguntas y respuestas.
    copy.questions = (copy.questions ?? []).map(question => ({

        ...question,

        id: createId(),

        answers: (question.answers ?? []).map(answer => ({

            ...answer,

            id: createId()

        }))

    }));


    // La copia comienza como borrador para evitar publicarla
    // accidentalmente en el catálogo de estudiantes.
    copy.status = status;

    copy.availableFrom = null;

    copy.availableUntil = null;

    copy.maxAttempts = null;


    copy.createdAt = new Date().toISOString();


    exams.push(copy);

    saveExams(exams);


    return copy;

}


// Obtener una comparación entre un examen original y su copia.
export function compareExams(originalId, copyId) {

    const exams = getExams();


    const original = exams.find(exam =>

        String(exam.id) === String(originalId)

    );


    const copy = exams.find(exam =>

        String(exam.id) === String(copyId)

    );


    if (!original || !copy) {

        throw new Error(
            "No se encontraron ambos exámenes."
        );

    }


    return {

        original: {

            id: original.id,

            title: original.title,

            code: original.code,

            questions: original.questions?.length ?? 0

        },

        copy: {

            id: copy.id,

            title: copy.title,

            code: copy.code,

            questions: copy.questions?.length ?? 0

        }

    };

}


// ============================================================
// FIN DE LA PARTE 3
// ============================================================

// ============================================================
// 10. NUEVOS TIPOS DE PREGUNTAS
// ============================================================

// Tipos disponibles:
// single-choice: selección única.
// true-false: verdadero o falso.
// multiple-select: selección de varias respuestas.
// short-answer: respuesta corta.


// Obtener los tipos de preguntas disponibles.
export function getAvailableQuestionTypes() {

    return [

        {
            id: "single-choice",
            name: "Selección única",
            description: "El estudiante selecciona una sola respuesta."
        },

        {
            id: "true-false",
            name: "Verdadero o falso",
            description: "El estudiante selecciona entre dos opciones."
        },

        {
            id: "multiple-select",
            name: "Selección múltiple",
            description: "El estudiante puede seleccionar varias respuestas."
        },

        {
            id: "short-answer",
            name: "Respuesta corta",
            description: "El estudiante escribe su propia respuesta."
        }

    ];

}


// Crear una plantilla según el tipo de pregunta.
export function createQuestionTemplate(type, text = "") {

    const question = {

        id: createId(),

        text,

        type,

        answers: [],

        expectedAnswers: []

    };


    if (type === "true-false") {

        question.answers = [

            {
                id: createId(),
                text: "Verdadero",
                correct: false
            },

            {
                id: createId(),
                text: "Falso",
                correct: false
            }

        ];

    }


    if (type === "single-choice") {

        question.answers = [

            {
                id: createId(),
                text: "",
                correct: false
            },

            {
                id: createId(),
                text: "",
                correct: false
            }

        ];

    }


    if (type === "multiple-select") {

        question.answers = [

            {
                id: createId(),
                text: "",
                correct: false
            },

            {
                id: createId(),
                text: "",
                correct: false
            }

        ];

    }


    if (type === "short-answer") {

        question.expectedAnswers = [];

    }


    if (
        ![
            "single-choice",
            "true-false",
            "multiple-select",
            "short-answer"
        ].includes(type)
    ) {

        throw new Error(
            "El tipo de pregunta no está disponible."
        );

    }


    return question;

}


// Validar preguntas de acuerdo con su tipo.
export function validateQuestionByType(question) {

    return validateBankQuestion(question);

}


// ============================================================
// 11. CALIFICACIÓN DE DIFERENTES TIPOS DE PREGUNTAS
// ============================================================


// Normalizar respuestas escritas.
// Ignora mayúsculas, espacios adicionales y tildes.

function normalizeAnswerText(value) {

    return String(value ?? "")

        .trim()

        .toLocaleLowerCase("es-CO")

        .normalize("NFD")

        .replace(/[\u0300-\u036f]/g, "")

        .replace(/\s+/g, " ");

}


// Calificar una pregunta individual.
// response puede ser:
// - Una identificación de respuesta.
// - Un arreglo de identificaciones.
// - Un texto escrito por el estudiante.

export function evaluateQuestion(question, response) {

    if (!question) {

        throw new Error("La pregunta no existe.");

    }


    const type = question.type ?? "single-choice";


    // --------------------------------------------------------
    // RESPUESTA CORTA
    // --------------------------------------------------------

    if (type === "short-answer") {

        const expectedAnswers =
            question.expectedAnswers ?? [];


        const normalizedResponse =
            normalizeAnswerText(response);


        const correct = expectedAnswers.some(answer =>

            normalizeAnswerText(answer) === normalizedResponse

        );


        return {

            questionId: question.id,

            type,

            correct,

            response: response ?? "",

            correctAnswers: expectedAnswers

        };

    }


    // --------------------------------------------------------
    // SELECCIÓN DE RESPUESTAS
    // --------------------------------------------------------

    const answers = question.answers ?? [];


    const correctAnswers = answers

        .filter(answer => answer.correct)

        .map(answer => String(answer.id));


    let selectedAnswers = [];


    if (type === "multiple-select") {

        selectedAnswers = Array.isArray(response)

            ? response.map(String)

            : [];

    } else {

        selectedAnswers = response === null ||
                          response === undefined ||
                          response === ""

            ? []

            : [String(response)];

    }


    const normalizedSelected = [...new Set(selectedAnswers)].sort();

    const normalizedCorrect = [...new Set(correctAnswers)].sort();


    // Para selección múltiple deben coincidir TODAS
    // las respuestas correctas, sin respuestas adicionales.

    const correct =

        normalizedSelected.length === normalizedCorrect.length &&

        normalizedSelected.every((answer, index) =>

            answer === normalizedCorrect[index]

        );


    return {

        questionId: question.id,

        type,

        correct,

        selectedAnswers: normalizedSelected,

        correctAnswers: normalizedCorrect

    };

}


// Calificar una evaluación completa.
//
// responses debe tener esta estructura:
//
// {
//    "idPregunta1": "idRespuesta",
//    "idPregunta2": ["idRespuesta1", "idRespuesta2"],
//    "idPregunta3": "Texto escrito"
// }

export function gradeExamSubmission(questions, responses = {}) {

    if (!Array.isArray(questions) || questions.length === 0) {

        throw new Error(
            "No hay preguntas para calificar."
        );

    }


    const getResponse = questionId => {

        if (responses instanceof Map) {

            return responses.get(String(questionId));

        }


        return responses[String(questionId)];

    };


    const details = questions.map(question => {

        return evaluateQuestion(

            question,

            getResponse(question.id)

        );

    });


    const correctCount = details.filter(item =>

        item.correct

    ).length;


    const totalQuestions = questions.length;


    const percentage = Math.round(

        (correctCount / totalQuestions) * 100

    );


    return {

        totalQuestions,

        correctAnswers: correctCount,

        incorrectAnswers: totalQuestions - correctCount,

        percentage,

        details

    };

}


// Determinar si un estudiante aprobó.
export function determineExamStatus(percentage, passingPercentage) {

    return Number(percentage) >= Number(passingPercentage)

        ? "Aprobado"

        : "No aprobado";

}


// ============================================================
// 12. SEGUIMIENTO DEL RENDIMIENTO ESTUDIANTIL
// ============================================================


// Obtener la evolución académica de un estudiante.
export function getStudentProgress(identification) {

    const results = getResultsByStudent(identification);


    const orderedResults = [...results].sort((a, b) =>

        new Date(a.completedAt) -
        new Date(b.completedAt)

    );


    const analytics = getAcademicAnalytics(results);


    const progress = orderedResults.map((result, index) => ({

        attempt: index + 1,

        examTitle: result.examTitle,

        percentage: Number(result.percentage),

        status: result.status,

        completedAt: result.completedAt

    }));


    const firstScore = progress[0]?.percentage ?? 0;

    const latestScore =
        progress[progress.length - 1]?.percentage ?? 0;


    return {

        identification: String(identification),

        studentName: results[0]?.studentName ?? "",

        totalAttempts: results.length,

        averageScore: analytics.averageScore,

        highestScore: analytics.highestScore,

        lowestScore: analytics.lowestScore,

        improvement: latestScore - firstScore,

        progress

    };

}


// Obtener un ranking de estudiantes.
// Ordena por promedio de calificaciones.

export function getStudentRanking() {

    const results = getResults();

    const students = new Map();


    results.forEach(result => {

        const id = String(result.studentIdentification);


        if (!students.has(id)) {

            students.set(id, {

                identification: id,

                name: result.studentName,

                scores: [],

                approved: 0,

                failed: 0

            });

        }


        const student = students.get(id);


        student.scores.push(
            Number(result.percentage)
        );


        if (result.status === "Aprobado") {

            student.approved++;

        } else {

            student.failed++;

        }

    });


    return Array.from(students.values())

        .map(student => {

            const average = student.scores.reduce(

                (sum, score) => sum + score,

                0

            ) / student.scores.length;


            return {

                identification: student.identification,

                name: student.name,

                attempts: student.scores.length,

                averageScore: Math.round(average),

                approved: student.approved,

                failed: student.failed

            };

        })

        .sort((a, b) =>

            b.averageScore - a.averageScore

        );

}


// Consultar el rendimiento de un estudiante
// en un examen específico.

export function getStudentExamPerformance(
    identification,
    examId
) {

    const results = getResultsByExam(examId).filter(result =>

        String(result.studentIdentification) ===
        String(identification)

    );


    return {

        identification: String(identification),

        examId,

        attempts: results.length,

        results,

        averageScore: getAcademicAnalytics(results).averageScore

    };

}


// ============================================================
// 13. ANÁLISIS DE PREGUNTAS
// ============================================================


// Calcular qué preguntas presentan mayor dificultad.
//
// Los resultados actuales de Acme School guardan
// questionId y correct dentro de cada respuesta.

export function getQuestionPerformance(examId) {

    const exam = getExams().find(item =>

        String(item.id) === String(examId)

    );


    if (!exam) {

        throw new Error("No se encontró el examen.");

    }


    const results = getResultsByExam(examId);


    return (exam.questions ?? []).map(question => {

        let attempts = 0;

        let correct = 0;


        results.forEach(result => {

            const answer = (result.answers ?? []).find(item =>

                String(item.questionId) === String(question.id)

            );


            if (!answer) {
                return;
            }


            attempts++;


            if (answer.correct) {
                correct++;
            }

        });


        const accuracy = attempts

            ? Math.round((correct / attempts) * 100)

            : 0;


        return {

            questionId: question.id,

            question: question.text,

            attempts,

            correct,

            incorrect: attempts - correct,

            accuracy,

            difficulty: attempts === 0

                ? "Sin datos"

                : accuracy < 40

                    ? "Difícil"

                    : accuracy < 70

                        ? "Intermedia"

                        : "Fácil"

        };

    });

}


// Obtener las preguntas con menor porcentaje de aciertos.
export function getMostDifficultQuestions(examId) {

    return getQuestionPerformance(examId)

        .filter(question => question.attempts > 0)

        .sort((a, b) => a.accuracy - b.accuracy);

}


// ============================================================
// 14. PANEL DE RESULTADOS
// ============================================================


// Crear un elemento HTML de forma segura.
function createElement(tag, text = "", className = "") {

    const element = document.createElement(tag);


    if (text !== "") {

        element.textContent = String(text);

    }


    if (className) {

        element.className = className;

    }


    return element;

}


// Crear una tarjeta estadística.
function createAnalyticsCard(title, value) {

    const card = createElement(
        "article",
        "",
        "advanced-stat-card"
    );


    card.append(

        createElement("span", title),

        createElement("strong", value)

    );


    return card;

}


// Mostrar los detalles de una evaluación.
function showResultDetails(result) {

    const previousDialog =
        document.getElementById("acme-result-details");


    previousDialog?.remove();


    const dialog = createElement(
        "dialog",
        "",
        "advanced-result-dialog"
    );


    dialog.id = "acme-result-details";


    const heading = createElement(
        "h2",
        `Resultado de ${result.studentName}`
    );


    const information = createElement(
        "p",
        `${result.examTitle} · ${result.percentage}% · ${result.status}`
    );


    const list = createElement("div");


    const exam = getExams().find(item =>

        String(item.id) === String(result.examId)

    );


    (result.answers ?? []).forEach(answer => {

        const question = result.questionsSnapshot?.find(item => String(item.id) === String(answer.questionId)) || exam?.questions?.find(item =>

            String(item.id) === String(answer.questionId)

        );


        const card = createElement(
            "article",
            "",
            "advanced-question-detail"
        );


        card.appendChild(

            createElement(
                "h3",
                question?.text ?? "Pregunta no disponible"
            )

        );


        card.appendChild(createElement("p", answer.correct ? "Correcta" : "Incorrecta", answer.correct ? "answer-correct" : "answer-incorrect"));
        const selectedTexts = answer.selectedTexts || (answer.response ? [answer.response] : (answer.selectedAnswerIds || [answer.selectedAnswerId]).filter(Boolean).map(id => question?.answers?.find(item => String(item.id) === String(id))?.text).filter(Boolean));
        const correctTexts = answer.correctTexts || question?.answers?.filter(item => item.correct).map(item => item.text) || [];
        card.appendChild(createElement("p", `Tu respuesta: ${selectedTexts.join(", ") || "Sin respuesta"}`));
        card.appendChild(createElement("p", `Respuesta correcta: ${correctTexts.join(", ") || "No disponible"}`));


        list.appendChild(card);

    });


    const closeButton = createElement(
        "button",
        "Cerrar"
    );


    closeButton.type = "button";

    closeButton.addEventListener("click", () => {

        dialog.close();

        dialog.remove();

    });


    dialog.append(

        heading,

        information,

        list,

        closeButton

    );


    document.body.appendChild(dialog);


    if (typeof dialog.showModal === "function") {

        dialog.showModal();

    } else {

        dialog.setAttribute("open", "");

    }

}


// Inicializar la interfaz de resultados.
//
// Para utilizarla, se necesita un contenedor:
// <main id="acme-advanced-results"></main>

export function initializeAdvancedResults(
    root = document.getElementById(RESULTS_ROOT_ID)
) {

    if (!root) {

        console.error(
            "No se encontró el contenedor de resultados."
        );

        return false;

    }


    root.replaceChildren();


    // --------------------------------------------------------
    // ENCABEZADO
    // --------------------------------------------------------

    const heading = createElement(
        "h1",
        "Resultados académicos"
    );


    const description = createElement(
        "p",
        "Consulta, filtra y analiza las evaluaciones realizadas."
    );


    // --------------------------------------------------------
    // FILTROS
    // --------------------------------------------------------

    const filtersContainer = createElement(
        "section",
        "",
        "advanced-filters"
    );


    const searchInput = document.createElement("input");

    searchInput.type = "search";

    searchInput.placeholder =
        "Buscar estudiante o examen";


    const examSelect = document.createElement("select");

    const allExamsOption = createElement(
        "option",
        "Todos los exámenes"
    );

    allExamsOption.value = "";

    examSelect.appendChild(allExamsOption);


    getExams().forEach(exam => {

        const option = createElement(
            "option",
            exam.title
        );

        option.value = exam.id;

        examSelect.appendChild(option);

    });


    const statusSelect = document.createElement("select");


    [

        ["", "Todos los estados"],

        ["Aprobado", "Aprobado"],

        ["No aprobado", "No aprobado"]

    ].forEach(([value, label]) => {

        const option = createElement(
            "option",
            label
        );

        option.value = value;

        statusSelect.appendChild(option);

    });


    const fromInput = document.createElement("input");

    fromInput.type = "date";

    fromInput.setAttribute(
        "aria-label",
        "Fecha inicial"
    );


    const toInput = document.createElement("input");

    toInput.type = "date";

    toInput.setAttribute(
        "aria-label",
        "Fecha final"
    );


    filtersContainer.append(

        searchInput,

        examSelect,

        statusSelect,

        fromInput,

        toInput

    );

    const historySection = createElement("section", "", "student-history-section");
    const historyHeading = createElement("h2", "Historial individual");
    const historySearch = document.createElement("input"); historySearch.type = "search"; historySearch.placeholder = "Identificación del estudiante";
    const historyButton = createElement("button", "Consultar historial"); historyButton.type = "button";
    const historyContent = createElement("div", "", "student-history-content");
    function renderStudentHistory(identification) {
        historyContent.replaceChildren();
        const records = getResultsByStudent(identification);
        if (!records.length) { historyContent.appendChild(createElement("p", "No hay evaluaciones para esta identificación.")); return; }
        historyContent.appendChild(createElement("h3", `${records[0].studentName || "Estudiante"} · ${identification}`));
        records.forEach(record => {
            const item = createElement("article", "", "student-history-item");
            item.append(createElement("strong", record.examTitle || "Examen"), createElement("span", `${record.percentage}% · ${record.status} · ${formatLocalDate(record.completedAt)}`));
            const detail = createElement("button", "Ver detalle"); detail.type = "button"; detail.addEventListener("click", () => showResultDetails(record)); item.appendChild(detail); historyContent.appendChild(item);
        });
    }
    historyButton.addEventListener("click", () => { if (historySearch.value.trim()) renderStudentHistory(historySearch.value.trim()); });
    historySearch.addEventListener("keydown", event => { if (event.key === "Enter") { event.preventDefault(); historyButton.click(); } });
    historySection.append(historyHeading, historySearch, historyButton, historyContent);


    // --------------------------------------------------------
    // ESTADÍSTICAS
    // --------------------------------------------------------

    const statsContainer = createElement(
        "section",
        "",
        "advanced-stats"
    );


    // --------------------------------------------------------
    // ACCIONES
    // --------------------------------------------------------

    const actionsContainer = createElement(
        "section",
        "",
        "advanced-actions"
    );


    const exportButton = createElement(
        "button",
        "Exportar CSV"
    );


    const backupButton = createElement(
        "button",
        "Descargar respaldo"
    );


    const restoreButton = createElement(
        "button",
        "Restaurar respaldo"
    );


    const fileInput = document.createElement("input");

    fileInput.type = "file";

    fileInput.accept = ".json,application/json";

    fileInput.hidden = true;


    actionsContainer.append(

        exportButton,

        backupButton,

        restoreButton,

        fileInput

    );


    // --------------------------------------------------------
    // TABLA
    // --------------------------------------------------------

    const tableContainer = createElement(
        "section",
        "",
        "advanced-table-container"
    );


    const table = document.createElement("table");

    const thead = document.createElement("thead");

    const headerRow = document.createElement("tr");


    [

        "Estudiante",

        "Identificación",

        "Examen",

        "Calificación",

        "Estado",

        "Fecha",

        "Acciones"

    ].forEach(title => {

        headerRow.appendChild(
            createElement("th", title)
        );

    });


    thead.appendChild(headerRow);


    const tbody = document.createElement("tbody");


    table.append(thead, tbody);

    tableContainer.appendChild(table);


    // --------------------------------------------------------
    // OBTENER FILTROS ACTUALES
    // --------------------------------------------------------

    function getCurrentFilters() {

        return {

            search: searchInput.value,

            examId: examSelect.value,

            status: statusSelect.value,

            from: fromInput.value,

            to: toInput.value

        };

    }


    // --------------------------------------------------------
    // ACTUALIZAR ESTADÍSTICAS Y TABLA
    // --------------------------------------------------------

    function render() {

        const results = filterResults(
            getCurrentFilters()
        );


        const analytics = getAcademicAnalytics(results);


        statsContainer.replaceChildren();


        statsContainer.append(

            createAnalyticsCard(
                "Evaluaciones realizadas",
                analytics.totalEvaluations
            ),

            createAnalyticsCard(
                "Aprobados",
                analytics.approved
            ),

            createAnalyticsCard(
                "No aprobados",
                analytics.failed
            ),

            createAnalyticsCard(
                "Promedio general",
                `${analytics.averageScore}%`
            ),

            createAnalyticsCard(
                "Tasa de aprobación",
                `${analytics.approvalRate}%`
            )

        );


        tbody.replaceChildren();


        if (!results.length) {

            const row = document.createElement("tr");

            const cell = createElement(
                "td",
                "No se encontraron resultados."
            );

            cell.colSpan = 7;

            row.appendChild(cell);

            tbody.appendChild(row);

            return;

        }


        results.forEach(result => {

            const row = document.createElement("tr");


            const values = [

                result.studentName,

                result.studentIdentification,

                result.examTitle,

                `${result.percentage}%`,

                result.status,

                formatLocalDate(result.completedAt)

            ];


            values.forEach(value => {

                row.appendChild(
                    createElement("td", value)
                );

            });


            const actionsCell = document.createElement("td");


            const detailButton = createElement(
                "button",
                "Ver detalle"
            );


            detailButton.type = "button";


            detailButton.addEventListener("click", () => {

                showResultDetails(result);

            });


            actionsCell.appendChild(detailButton);
            const historyButton = createElement("button", "Historial"); historyButton.type = "button"; historyButton.addEventListener("click", () => { historySearch.value = result.studentIdentification || ""; renderStudentHistory(historySearch.value); historySection.scrollIntoView({ behavior: "smooth", block: "center" }); }); actionsCell.appendChild(historyButton);

            row.appendChild(actionsCell);

            tbody.appendChild(row);

        });

    }


    // --------------------------------------------------------
    // EVENTOS DE FILTROS
    // --------------------------------------------------------

    [

        searchInput,

        examSelect,

        statusSelect,

        fromInput,

        toInput

    ].forEach(input => {

        input.addEventListener("input", render);

        input.addEventListener("change", render);

    });


    // --------------------------------------------------------
    // EXPORTAR RESULTADOS
    // --------------------------------------------------------

    exportButton.addEventListener("click", () => {

        try {

            const quantity = exportResultsCSV(
                getCurrentFilters()
            );


            alert(
                `Se exportaron ${quantity} resultados correctamente.`
            );

        } catch (error) {

            alert(error.message);

        }

    });


    // --------------------------------------------------------
    // DESCARGAR RESPALDO
    // --------------------------------------------------------

    backupButton.addEventListener("click", () => {

        downloadAcademicBackup();

    });


    // --------------------------------------------------------
    // RESTAURAR RESPALDO
    // --------------------------------------------------------

    restoreButton.addEventListener("click", () => {

        fileInput.click();

    });


    fileInput.addEventListener("change", async () => {

        const file = fileInput.files?.[0];


        if (!file) {
            return;
        }


        try {

            const backup = await readBackupFile(file);


            const confirmation = confirm(

                "¿Deseas reemplazar los exámenes y resultados actuales con los datos del respaldo?"

            );


            if (!confirmation) {
                return;
            }


            const restored = restoreAcademicBackup(
                backup,
                { replace: true }
            );


            alert(

                `Respaldo restaurado.\n` +

                `Exámenes: ${restored.exams}\n` +

                `Resultados: ${restored.results}\n` +

                `Preguntas: ${restored.questions}`

            );


            // Actualizar la interfaz.
            render();


        } catch (error) {

            alert(error.message);

        } finally {

            fileInput.value = "";

        }

    });


    // --------------------------------------------------------
    // AGREGAR ELEMENTOS A LA PÁGINA
    // --------------------------------------------------------

    root.append(

        heading,

        description,

        filtersContainer,

        historySection,

        statsContainer,

        actionsContainer,

        tableContainer

    );


    // Primera carga.
    render();


    return true;

}


// ============================================================
// FIN DE LA PARTE 4
// ============================================================
