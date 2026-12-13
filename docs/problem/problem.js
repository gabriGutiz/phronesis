import { getProblemPath } from "../assets/js/problem-catalog.js";

const problemFolderId = new URLSearchParams(window.location.search).get("id");
const problemPath = getProblemPath(problemFolderId);
const pathElement = document.querySelector("#problem-path");
const missingPathMessage = document.querySelector("#missing-problem-path");

if (problemPath) {
    pathElement.textContent = problemPath;
} else {
    pathElement.hidden = true;
    missingPathMessage.hidden = false;
}
