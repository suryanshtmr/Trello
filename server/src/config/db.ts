import mongoose from 'mongoose';
export async function connectDB(): Promise<void> {
    try{
        const uri= process.env.MONGO_URI  as string;
        await mongoose.connect(uri)
        console.log('MongoDB connected successfully');

    }catch(error){
        console.error('Error connecting to MongoDB:', error);
        process.exit(1); // Exit the process with an error code
    }
}

