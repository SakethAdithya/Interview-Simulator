async function fetchLogin() {
    try {
        const res = await fetch('http://localhost:5000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'saketaditya72@gmail.com', password: 'test' })
        });
        const data = await res.json();
        console.log("RESPONSE:", JSON.stringify(data, null, 2));
    } catch (err) {
        console.error("FETCH ERROR:", err);
    }
}
fetchLogin();
