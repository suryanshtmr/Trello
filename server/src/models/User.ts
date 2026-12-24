import * as bcrypt from 'bcryptjs';
import { Schema, Document, model } from "mongoose";

export interface IUser extends Document{
    username:string;
    email:string;
    password:string;
    comparePassword(candidatePassword:string):Promise<boolean>;
}

const userSchema = new Schema<IUser>({
    username:{
        type:String,
        required:true,
        unique:true,
        trim:true
    },
    email:{
        type:String,
        required:true,
        unique:true,
        trim:true,
        lowercase:true
    },
    password:{
        type:String,
        required:true,
    }
},{
    timestamps:true
});

userSchema.pre('save',async function():Promise<void>{
    if(!this.isModified('password')){
        return ;
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password,salt);
    
    return;
});

userSchema.methods.comparePassword = async function(candidatePassword:string):Promise<boolean>{
    return bcrypt.compare(candidatePassword,this.password);
}

export const User = model<IUser>('User',userSchema);