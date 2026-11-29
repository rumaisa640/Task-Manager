
pipeline {
    agent any

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Validate Project') {
            steps {
                script {
                    if (!fileExists('public/index.html')) {
                        error 'Website index.html not found!'
                    }
                    if (!fileExists('Dockerfile')) {
                        error 'Dockerfile not found!'
                    }
                }
                echo 'Project files verified successfully!'
            }
        }

        stage('Build Docker Image') {
            steps {
                sh 'docker build -t taskflow-web:${BUILD_NUMBER} .'
            }
        }

        stage('Deploy Website') {
            steps {
                sh '''
                    docker stop taskflow-web || true
                    docker rm taskflow-web || true
                    docker run -d --name taskflow-web \
                      -p 8080:80 \
                      --restart always \
                      taskflow-web:${BUILD_NUMBER}
                '''
            }
        }
    }

    post {
        success {
            echo 'TaskFlow successfully built and deployed!'
        }
        failure {
            echo 'Pipeline failed. Check the console output.'
        }
    }
}
