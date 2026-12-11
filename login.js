
const loginForm = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const showPassword = document.getElementById("show-password");
const loginMessage = document.getElementById("login-message");
const submitBtn = document.getElementById("submit-btn");
const toggleBtn = document.getElementById("toggle-btn");
const toggleText = document.getElementById("toggle-text");
const subtitle = document.getElementById("subtitle");

let isRegistering = false;

// Redirect if the user is already logged in
if (sessionStorage.getItem("currentUser")) {
    window.location.replace("index.html");
}

// Switch between login and registration
toggleBtn.addEventListener("click", () => {
    isRegistering = !isRegistering;
    loginMessage.textContent = "";
    loginForm.reset();
    passwordInput.type = "password";

    if (isRegistering) {
        subtitle.textContent = "Create your account";
        submitBtn.textContent = "Sign Up";
        toggleText.textContent = "Already have an account?";
        toggleBtn.textContent = "Log In";
    } else {
        subtitle.textContent = "Sign in to start the show";
        submitBtn.textContent = "Log In";
        toggleText.textContent = "Don't have an account?";
        toggleBtn.textContent = "Sign Up";
    }
});

// Show or hide the password
showPassword.addEventListener("change", () => {
    passwordInput.type = showPassword.checked
        ? "text"
        : "password";
});

// Handle login and registration
loginForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    const users = JSON.parse(
        localStorage.getItem("visualizerUsers") || "[]"
    );

    if (!username || !password) {
        loginMessage.textContent = "Please fill in all fields.";
        return;
    }

    if (isRegistering) {
        // Check if the username already exists
        const existingUser = users.find(
            user => user.username === username
        );

        if (existingUser) {
            loginMessage.textContent = "Username already exists.";
            return;
        }

        if (password.length < 6) {
            loginMessage.textContent =
                "Password must be at least 6 characters.";
            return;
        }

        // Save demo account
        users.push({ username, password });

        localStorage.setItem(
            "visualizerUsers",
            JSON.stringify(users)
        );

        sessionStorage.setItem("currentUser", username);
        window.location.replace("index.html");

    } else {
        // Check login credentials
        const user = users.find(
            user =>
                user.username === username &&
                user.password === password
        );

        if (user) {
            sessionStorage.setItem("currentUser", username);
            window.location.replace("index.html");
        } else {
            loginMessage.textContent =
                "Incorrect username or password.";
        }
    }
});
