import express from "express";
import { getPGById } from "../controllers/pg.js";



const router = express.Router();
router.get("/:id",getPGById);


export default router;