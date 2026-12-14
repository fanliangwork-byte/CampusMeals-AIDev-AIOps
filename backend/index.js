const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const menu = [
    { id: 1, name: 'Spring Rolls', category: 'Appetizers', price: 4.99 },
    { id: 2, name: 'Chicken Wings', category: 'Appetizers', price: 6.99 },
    { id: 3, name: 'Tomato Soup', category: 'Soups', price: 4.99 },
    { id: 4, name: 'Chicken Soup', category: 'Soups', price: 5.99 },
    { id: 5, name: 'Chicken Rice Bowl', category: 'Main Courses', price: 9.99 },
    { id: 6, name: 'Beef Noodles', category: 'Main Courses', price: 10.99 },
    { id: 7, name: 'French Fries', category: 'Sides', price: 3.49 },
    { id: 8, name: 'Garden Salad', category: 'Sides', price: 3.99 },
    { id: 9, name: 'Cheesecake', category: 'Desserts', price: 4.99 },
    { id: 10, name: 'Ice Cream', category: 'Desserts', price: 3.99 },
    { id: 11, name: 'Orange Juice', category: 'Drinks', price: 2.99 },
    { id: 12, name: 'Iced Tea', category: 'Drinks', price: 2.49 }
];

app.get('/', (req, res) => {
    res.send('CampusMeals API is running');
});

app.get('/api/health', (req, res) => {
    res.json({ status: 'healthy' });
});

app.get('/api/menu', (req, res) => {
    res.json(menu);
});

const orders = [];

app.post('/api/orders', (req, res) => {
    const session = getSession(req);

    if (!session) {
        return res.status(401).json({
            message: 'Please sign in.'
        });
    }

    const { items, menuDay, pickup, paymentMethod } = req.body;

    if (!Array.isArray(items) || items.length === 0 ||
        !pickup?.name || !pickup?.location ||
        !pickup?.time || !paymentMethod) {

        return res.status(400).json({
            message: 'Invalid order information'
        });
    }
    const selectedDay = getMenuDays().find(day =>
        day.date === menuDay
    );

    if (!selectedDay ||
        !selectedDay.slots.includes(pickup.time)) {

        return res.status(400).json({
            message: 'Please select an available pickup date and time.'
        });
    }
    const orderItems = [];

    for (const item of items) {
        const food = menu.find(m => m.id === item.id);

        if (!food || !Number.isInteger(item.quantity) ||
            item.quantity < 1) {
            return res.status(400).json({
                message: 'Invalid menu item'
            });
        }

        orderItems.push({
            ...food,
            quantity: item.quantity
        });
    }

    const subtotal = Number(orderItems.reduce(
        (sum, item) => sum + item.price * item.quantity, 0
    ).toFixed(2));

    const tax = Number((subtotal * 0.08).toFixed(2));

    const order = {
        id: require('node:crypto').randomUUID(),
        items: orderItems,
        menuDay,
        pickup,
        paymentMethod,
        subtotal,
        tax,
        total: Number((subtotal + tax).toFixed(2)),
        createdAt: new Date().toISOString(),
        email: session.email,
        status: 'Confirmed',
        placedDate: getMenuDays()[0].date
    };

    orders.push(order);

    res.status(201).json(order);
});
const crypto = require('node:crypto');
const accounts = [];
const sessions = [];

app.post('/api/signup', (req, res) => {
    const { email, password } = req.body;

    if (typeof email !== 'string' ||
        !email.includes('@') ||
        typeof password !== 'string' ||
        password.length < 8) {

        return res.status(400).json({
            message: 'Enter a valid email and at least 8 password characters.'
        });
    }

    const existing = accounts.find(a => a.email === email);

    if (existing) {
        return res.status(400).json({
            message: 'Email already exists.'
        });
    }

    const salt = crypto.randomBytes(16).toString('hex');

    const account = {
        email: email,
        salt: salt,
        passwordHash: crypto.scryptSync(password, salt, 64).toString('hex')
    };

    accounts.push(account);

    res.status(201).json({
        message: 'Account created successfully.'
    });
});

app.post('/api/signin', (req, res) => {
    const { email, password } = req.body;

    const account = accounts.find(a => a.email === email);

    if (!account || typeof password !== 'string') {
        return res.status(401).json({
            message: 'Invalid email or password.'
        });
    }

    const passwordHash = crypto.scryptSync(
        password, account.salt, 64
    );

    if (!crypto.timingSafeEqual(
        passwordHash, Buffer.from(account.passwordHash, 'hex')
    )) {
        return res.status(401).json({
            message: 'Invalid email or password.'
        });
    }

    const session = {
        email: account.email,
        token: crypto.randomUUID()
    };

    sessions.push(session);

    res.json(session);
});

function getSession(req) {
    const authorization = req.headers.authorization;

    return sessions.find(s =>
        authorization === 'Bearer ' + s.token
    );
}

app.get('/api/orders', (req, res) => {
    const session = getSession(req);

    if (!session) {
        return res.status(401).json({
            message: 'Please sign in.'
        });
    }

    const myOrders = orders.filter(
        order => order.email === session.email
    ).reverse();

    res.json(myOrders);
});

function getMenuDays() {
    const now = new Date();

    const today = now.toLocaleDateString('sv-SE', {
        timeZone: 'America/Chicago'
    });

    const currentTime = now.toLocaleTimeString('en-GB', {
        timeZone: 'America/Chicago',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    });

    const labels = [
        'Today',
        'Tomorrow',
        'Day After Tomorrow'
    ];

    const times = [
        '11:30 AM',
        '12:00 PM',
        '12:30 PM',
        '1:00 PM'
    ];

    const hours = [
        '11:30',
        '12:00',
        '12:30',
        '13:00'
    ];

    const days = [];

    for (let i = 0; i < 3; i++) {
        const date = new Date(today + 'T12:00:00Z');
        date.setUTCDate(date.getUTCDate() + i);

        const slots = [];

        for (let j = 0; j < times.length; j++) {
            const currentMinutes =
                Number(currentTime.split(':')[0]) * 60 +
                Number(currentTime.split(':')[1]);

            const pickupMinutes =
                Number(hours[j].split(':')[0]) * 60 +
                Number(hours[j].split(':')[1]);

            if (i > 0 || pickupMinutes - currentMinutes >= 30) {
                slots.push(times[j]);
            }
        }

        days.push({
            label: labels[i],
            date: date.toISOString().slice(0, 10),
            slots: slots
        });
    }

    return days;
}

app.get('/api/menu-days', (req, res) => {
    res.json(getMenuDays());
});

app.put('/api/orders/:id/complete', (req, res) => {
    const session = getSession(req);

    if (!session) {
        return res.status(401).json({
            message: 'Please sign in.'
        });
    }

    const order = orders.find(o =>
        o.id === req.params.id &&
        o.email === session.email
    );

    if (!order) {
        return res.status(404).json({
            message: 'Order not found.'
        });
    }

    order.status = 'Completed';

    res.json(order);
});
app.listen(PORT, '0.0.0.0', () => {
    console.log(`CampusMeals API running on port ${PORT}`);
});