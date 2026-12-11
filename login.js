const loginForm = document.getElementById("login-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const showPassword = document.getElementById("show-password");
const loginMessage = document.getElementById("login-message");
const submitBtn = document.getElementById("submit-btn");
const toggleBtn = document.getElementById("toggle-btn");
const toggleText = document.getElementById("toggle-text");
const subtitle = document.getElementById("subtitle");

let isRegistering = false;

// Redirect if the user is already logged in
async function checkSession() {
    const { data: { session } } = await supabaseClient.auth.getSession();

    if (session) {
        window.location.replace("index.html");
    }
}

checkSession();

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
loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    loginMessage.textContent = "";
    loginMessage.style.color = "#ff3d7f";
    submitBtn.disabled = true;
    toggleBtn.disabled = true;

    try {
        if (isRegistering) {
            // Create a Supabase account
            const { data, error } = await supabaseClient.auth.signUp({
                email,
                password
            });

            if (error) {
                loginMessage.textContent = error.message;
                return;
            }

            if (data.session) {
                window.location.replace("index.html");
            } else {
                loginMessage.style.color = "#3dd6ff";
                loginMessage.textContent =
                    "Check your email to confirm your account.";
            }

        } else {
            // Log in through Supabase
            const { error } = await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

            if (error) {
                loginMessage.textContent = error.message;
                return;
            }

            window.location.replace("index.html");
        }
    } catch (error) {
        loginMessage.textContent = "Something went wrong. Please try again.";
    } finally {
        submitBtn.disabled = false;
        toggleBtn.disabled = false;
    }
});