import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import {env} from '../config/env.js';
import {connectDB} from '../config/db.js';

import {User} from '../models/user.model.js';
import { Product } from '../models/product.model.js';

const users = [
    {name:'Admin User', email:'admin@stockms.com', password:'Admin@123', role:'admin'},
    {name:'Staff User', email:'staff@stockms.com', password:'Staff@123', role:'staff'},
];

const products = [
  {
    name: 'Sunsilk Shampoo',
    variants: [
      { sku: 'SUNSILK-5ML', size: 5, unit: 'ml', price: 500, stock: 200, lowStockLevel: 20 },
      { sku: 'SUNSILK-180ML', size: 180, unit: 'ml', price: 18000, stock: 8, lowStockLevel: 10 },
    ],
  },
  {
    name: 'Blue Pen',
    variants: [
      { sku: 'PEN-BLUE', size: 1, unit: 'piece', price: 1000, stock: 150, lowStockLevel: 25 },
    ],
  },
  {
    name: 'Notebook',
    variants: [
      { sku: 'NB-100', size: 1, unit: 'piece', price: 4000, stock: 60, lowStockLevel: 10 },
      { sku: 'NB-200', size: 1, unit: 'piece', price: 7000, stock: 5, lowStockLevel: 10 },
    ],
  },
  {
    name: 'Basmati Rice',
    variants: [
      { sku: 'RICE-1KG', size: 1, unit: 'kg', price: 9000, stock: 80, lowStockLevel: 15 },
      { sku: 'RICE-5KG', size: 5, unit: 'kg', price: 42000, stock: 12, lowStockLevel: 10 },
    ],
  },
];

const seed = async() =>{
    try{
        await connectDB(env.mongoUri);
        // For Users
        for(const {password, ...data} of users){
            if(await User.exists({email: data.email})){
                console.log(`Skipped (already exists): ${data.email}`);
                continue;
            }

            const passwordHash = await bcrypt.hash(password, 10);
            await User.create({...data, passwordHash});
            console.log(`Created: ${data.email}`);
        }

        for (const product of products) {
            if (await Product.exists({ name: product.name })) {
              console.log(`Skipped (already exists): ${product.name}`);
              continue;
            }
            await Product.create(product);
            console.log(`Created: ${product.name}`);
          }


    }catch(error){
        console.error('Seed Failed:', error);
        process.exitCode = 1;
    }finally{
        await mongoose.disconnect();
    }
};

seed();