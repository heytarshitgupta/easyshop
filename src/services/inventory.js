const Product = require('../models/Product');

const getProducts = async (userId) => {
    return await Product.find({ userId });
};

const saveProduct = async (name, price, stock, category, description, image, expiryDate, mfgDate, lowStockThreshold, userId) => {
    try {
        const newProduct = new Product({
            name, price, stock, category, description, image, expiryDate, mfgDate, lowStockThreshold, userId
        });
        await newProduct.save();
        return { success: true, product: newProduct };
    } catch (err) {
        return { error: err.message };
    }
};

const updateProduct = async (id, updateData, userId) => {
    try {
        // Remove any undefined/empty fields so we don't wipe existing data
        Object.keys(updateData).forEach(key => {
            if (updateData[key] === '' || updateData[key] === undefined) delete updateData[key];
        });
        
        // Secure update: Only update if the product belongs to the user
        const updated = await Product.findOneAndUpdate(
            { _id: id, userId: userId }, 
            { $set: updateData }, 
            { returnDocument: 'after' }
        );
        return updated;
    } catch (err) {
        console.error('updateProduct error:', err.message);
        return null;
    }
};

const deleteProduct = async (id, userId) => {
    try {
        const result = await Product.findOneAndDelete({ _id: id, userId: userId });
        return result ? true : null;
    } catch (err) {
        console.error('deleteProduct error:', err.message);
        return null;
    }
};

module.exports = { getProducts, saveProduct, updateProduct, deleteProduct };
