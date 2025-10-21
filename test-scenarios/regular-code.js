// Regular code scenario - should select Engineering Bot (E)
class UserService {
  constructor(database) {
    this.db = database;
  }

  async createUser(userData) {
    try {
      const user = await this.db.users.create({
        name: userData.name,
        email: userData.email,
        age: userData.age
      });
      
      return {
        success: true,
        user: user,
        message: 'User created successfully'
      };
    } catch (error) {
      console.error('Error creating user:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getUserById(id) {
    try {
      const user = await this.db.users.findById(id);
      if (!user) {
        throw new Error('User not found');
      }
      return user;
    } catch (error) {
      console.error('Error fetching user:', error);
      throw error;
    }
  }

  async updateUser(id, updateData) {
    try {
      const user = await this.db.users.update(id, updateData);
      return {
        success: true,
        user: user,
        message: 'User updated successfully'
      };
    } catch (error) {
      console.error('Error updating user:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async deleteUser(id) {
    try {
      await this.db.users.delete(id);
      return {
        success: true,
        message: 'User deleted successfully'
      };
    } catch (error) {
      console.error('Error deleting user:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = UserService;

// This file should trigger Engineering Bot selection
// Regular business logic code without security keywords or test patterns





