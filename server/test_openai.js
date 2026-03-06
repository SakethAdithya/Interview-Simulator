"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const openai_1 = __importDefault(require("openai"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const openai = new openai_1.default({ apiKey: process.env.OPENAI_API_KEY });
function test() {
    return __awaiter(this, void 0, void 0, function* () {
        var _a;
        try {
            console.log('Testing with key:', ((_a = process.env.OPENAI_API_KEY) === null || _a === void 0 ? void 0 : _a.substring(0, 15)) + '...');
            const completion = yield openai.chat.completions.create({
                messages: [{ role: 'user', content: 'Say hello' }],
                model: 'gpt-3.5-turbo',
            });
            console.log('Success:', completion.choices[0].message.content);
        }
        catch (e) {
            console.error('Error:', e.message);
        }
    });
}
test();
//# sourceMappingURL=test_openai.js.map