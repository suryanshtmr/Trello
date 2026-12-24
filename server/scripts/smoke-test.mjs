// Run only against a disposable development database.
// This creates two test users and removes the boards created during the test.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const base = process.env.TEST_API_URL || 'http://localhost:5000/api';
const suffix = randomUUID().slice(0, 12);

async function call(method, path, { token, body, status = 200 } = {}) {
    const response = await fetch(base + path, {
        method,
        headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(body !== undefined ? { 'Content-Type': 'application/json' } : {})
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    });
    const raw = await response.text();
    assert.equal(response.status, status, `${method} ${path}: ${response.status} ${raw}`);
    return raw ? JSON.parse(raw) : undefined;
}

async function signupAndLogin(index) {
    const account = { username: `test_${suffix}_${index}`, email: `${suffix}_${index}@example.test`, password: `Test-${suffix}!123` };
    const created = await call('POST', '/auth/signup', { body: account, status: 201 });
    assert.ok(created.id);
    assert.ok(!('password' in created));
    const { token, user } = await call('POST', '/auth/login', { body: { email: account.email, password: account.password } });
    assert.ok(token);
    assert.equal(user.username, account.username);
    return token;
}

const token = await signupAndLogin(1);
const foreignToken = await signupAndLogin(2);
await call('GET', '/boards', { status: 401 });
await call('POST', '/boards', { token, body: { name: '  ' }, status: 400 });
const board = await call('POST', '/boards', { token, body: { name: 'Test project' }, status: 201 });
assert.match(board.id, /^[a-f0-9]{24}$/);
assert.ok(board.createdAt);
try {
    const boards = await call('GET', '/boards', { token });
    assert.ok(boards.some((entry) => entry.id === board.id));
    assert.equal((await call('GET', '/boards', { token: foreignToken })).length, 0);
    await call('GET', `/boards/${board.id}`, { token: foreignToken, status: 404 });
    await call('GET', `/lists?boardId=${board.id}`, { token: foreignToken, status: 404 });
    await call('DELETE', `/boards/${board.id}`, { token: foreignToken, status: 404 });
    const updated = await call('PATCH', `/boards/${board.id}`, { token, body: { name: 'Renamed' } });
    assert.equal(updated.name, 'Renamed');

    const todo = await call('POST', '/lists', { token, body: { name: 'To do', boardId: board.id }, status: 201 });
    const done = await call('POST', '/lists', { token, body: { name: 'Done', boardId: board.id }, status: 201 });
    assert.equal(todo.order, 0);
    assert.equal(done.order, 1);
    assert.deepEqual(todo.cards, []);
    await call('POST', '/lists', { token: foreignToken, body: { name: 'Unauthorized', boardId: board.id }, status: 404 });
    await call('POST', '/cards', { token: foreignToken, body: { title: 'Unauthorized', listId: todo._id }, status: 404 });
    await call('DELETE', `/lists/${todo._id}`, { token: foreignToken, status: 404 });

    const card = await call('POST', '/cards', { token, body: { title: 'Test task', listId: todo._id }, status: 201 });
    assert.equal(card.list, todo._id);
    assert.deepEqual(card.labels, []);
    await call('PATCH', `/cards/${card._id}`, { token: foreignToken, body: { title: 'Unauthorized' }, status: 404 });
    await call('DELETE', `/cards/${card._id}`, { token: foreignToken, status: 404 });
    await call('PATCH', `/cards/${card._id}`, { token, body: { labels: ['invalid'] }, status: 400 });

    const edited = await call('PATCH', `/cards/${card._id}`, {
        token, body: { title: 'Updated task', description: 'Details', dueDate: '2030-01-01', labels: ['design', 'urgent'], listId: done._id, order: 0 }
    });
    assert.equal(edited.list, done._id);
    assert.equal(edited.title, 'Updated task');
    assert.equal(edited.description, 'Details');
    assert.deepEqual(edited.labels, ['design', 'urgent']);
    assert.ok(edited.dueDate.startsWith('2030-01-01'));
    const lists = await call('GET', `/lists?boardId=${board.id}`, { token });
    assert.equal(lists.find((list) => list._id === todo._id).cards.length, 0);
    assert.equal(lists.find((list) => list._id === done._id).cards[0]._id, card._id);

    await call('DELETE', `/cards/${card._id}`, { token, status: 204 });
    await call('DELETE', `/lists/${todo._id}`, { token, status: 204 });
    const leftover = await call('POST', '/cards', { token, body: { title: 'Cascade check', listId: done._id }, status: 201 });
    await call('DELETE', `/boards/${board.id}`, { token, status: 204 });
    await call('GET', `/boards/${board.id}`, { token, status: 404 });
    await call('PATCH', `/cards/${leftover._id}`, { token, body: { title: 'Removed' }, status: 404 });
    console.log('PASS: auth, board CRUD, lists, card CRUD/move/labels/due date, ownership checks, and delete flow.');
} finally {
    // A successful run already removed the board; cleanup on a failed test.
    await fetch(base + `/boards/${board.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
}
