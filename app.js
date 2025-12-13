const API_BASE_URL = CONFIG.API_BASE_URL;

// Show error message
function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    errorDiv.innerHTML = `
        <span class="error-text">${escapeHtml(message)}</span>
        <button class="error-close" onclick="hideError()">&times;</button>
    `;
    errorDiv.style.display = 'flex';
}

// Hide error message
function hideError() {
    document.getElementById('errorMessage').style.display = 'none';
}

// BMI form submission
document.getElementById('bmiForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideError();

    const height = parseFloat(document.getElementById('heightInput').value);
    const weight = parseFloat(document.getElementById('weightInput').value);

    // Client-side validation
    if (isNaN(height) || isNaN(weight) || height <= 0 || weight <= 0) {
        showError('身長と体重は正の数値を入力してください');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/bmi`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                height: height,
                weight: weight
            })
        });

        if (response.ok) {
            const result = await response.json();
            displayResult(result);
        } else {
            const errorText = await response.text();
            showError(`BMIの計算に失敗しました: ${errorText || response.statusText}`);
        }
    } catch (error) {
        console.error('Error:', error);
        showError(`サーバーへの接続に失敗しました: ${error.message}`);
    }
});

// Display BMI result
function displayResult(result) {
    document.getElementById('bmiValue').textContent = result.bmi.toFixed(2);
    document.getElementById('categoryValue').textContent = result.category;
    document.getElementById('adviceValue').textContent = result.advice;
    document.getElementById('resultHeight').textContent = `${result.height} cm`;
    document.getElementById('resultWeight').textContent = `${result.weight} kg`;

    // Set category color
    const categoryElement = document.getElementById('categoryValue');
    categoryElement.className = 'result-category ' + getCategoryClass(result.bmi);

    // Show result card
    document.getElementById('resultCard').style.display = 'block';

    // Scroll to result
    document.getElementById('resultCard').scrollIntoView({ behavior: 'smooth' });
}

// Get CSS class based on BMI category
function getCategoryClass(bmi) {
    if (bmi < 18.5) return 'underweight';
    if (bmi < 25) return 'normal';
    if (bmi < 30) return 'overweight';
    if (bmi < 35) return 'obese1';
    if (bmi < 40) return 'obese2';
    return 'obese3';
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
