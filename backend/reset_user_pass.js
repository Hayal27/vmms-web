const db = require('./models/db');
const bcrypt = require('bcrypt');

async function resetPassword() {
    try {
        const newPassword = 'password123';
        const hashedPassword = await bcrypt.hash(newPassword, 12);
        const [result] = await db.execute('UPDATE users SET password = ? WHERE user_id = 18', [hashedPassword]);

        if (result.affectedRows > 0) {
            console.log('✅ Password for user 18 (ienetwork@gmail.com) has been reset to: ' + newPassword);
        } else {
            console.log('❌ User 18 not found.');
        }
        process.exit(0);
    } catch (err) {
        console.error('❌ Error resetting password:', err);
        process.exit(1);
    }
}

resetPassword();
