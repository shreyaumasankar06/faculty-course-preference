const fetch = require('node-fetch');

const logIn = async () => {
    const res = await fetch('http://localhost:5001/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@university.edu', password: 'admin123' })
    });
    const cookie = res.headers.get('set-cookie');
    const loginJson = await res.json();
    console.log('Login:', res.status, loginJson);

    const coursesRes = await fetch('http://localhost:5001/api/courses', {
        headers: { 'Cookie': cookie }
    });
    const courses = await coursesRes.json();
    console.log('Courses:', courses.length);
    if(courses.length > 0) {
        const delRes = await fetch('http://localhost:5001/api/courses/' + courses[0].id, {
            method: 'DELETE',
            headers: { 'Cookie': cookie }
        });
        const delBody = await delRes.text();
        console.log('Delete status:', delRes.status);
        console.log('Delete body:', delBody);
    }
};

logIn().catch(console.error);
