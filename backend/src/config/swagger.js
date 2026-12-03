
const swaggerJsDoc = require('swagger-jsdoc');

const opcoes = {
    definition: {
        openapi: '3.0.0',

        info: {
            title: 'EcoColeta API',
            version: '1.0.0',
            description: 'Documentação da API do sistema EcoColeta'
        },

        servers: [
            {
                url: 'http://localhost:3000/api',
                description: 'Servidor local'
            }
        ],

        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                    description: 'Informe seu token JWT'
                }
            }
        }
    },

    apis: ['./src/routes/*.js']
};

const swaggerSpec = swaggerJsDoc(opcoes);

module.exports = swaggerSpec;
