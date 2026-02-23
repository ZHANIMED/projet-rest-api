const {check, validationResult} = require("express-validator");

exports.registerValidation =() => [
check("firstname","veuillez entrer votre prénom").not().isEmpty(),

check("name","veuillez entrer votre nom").not().isEmpty(),
check("email","veuillez entrer votre adresse email").isEmail(),
check("password","le mot de passe doit contenir au moins 6 caractères").isLength({min:6}),
]
exports.loginValidation =() => [
check("email","veuillez entrer votre adresse email").isEmail(),
check("password","le mot de passe doit contenir au moins 6 caractères").isLength({min:6}),
]


exports.validation = (req,res,next) => {
const errors = validationResult(req);
if(!errors.isEmpty()){
    return res.status(400).json({errors: errors.array()})
}   
next(); 
}
