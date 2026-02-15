pipeline {

  agent any

  environment {

      DOCKERHUB_CREDENTIALS = credentials('dockerhub-creds')
      DOCKERHUB_USERNAME = "${DOCKERHUB_CREDENTIALS_USR}"
      DOCKERHUB_PASSWORD = "${DOCKERHUB_CREDENTIALS_PSW}"
      K8S_NAMESPACE = "todo-app"
      FRONTEND_IMAGE = "rajsoni968392/frontend-modern-todo-app"
      BACKEND_IMAGE = "rajsoni968392/backend-modern-todo-app"

  }

  stages {

     stage('Checkout') {
       steps {
         git branch: 'main', url: 'https://github.com/therajsoni/MODERN_BLOG_APP_backend.git'
        }
      }
      stage('Build Docker Images') {
        steps {
       script {
       sh "docker build -t ${BACKEND_IMAGE}:latest ./backend"
        sh "docker build -t ${FRONTEND_IMAGE}:latest ./frontend"
     }
    }
   }
      stage('Push Docker Image') {
         steps {
                 script{
              sh "echo ${DOCKERHUB_PASSWORD} | docker login -u ${DOCKERHUB_USERNAME} --password-stdin"
                    sh "docker push ${BACKEND_IMAGE}:latest"
                    sh "docker push ${FRONTEND_IMAGE}:latest"
}
}
      }

  

 stage('Deploy to Kubernetes') {
            steps {
                script {
                    // Update image tag in k8s deployment YAML
                    sh "kubectl set image deployment/backend backend=${BACKEND_IMAGE}:latest -n ${K8S_NAMESPACE}"
                    sh "kubectl set image deployment/frontend frontend=${FRONTEND_IMAGE}:latest -n ${K8S_NAMESPACE}"

                    // Optional: check pods
                    sh "kubectl get pods -n ${K8S_NAMESPACE}"
                    sh "kubectl get svc -n ${K8S_NAMESPACE}"
                }
            }
        }
}

post {

 success {
   echo "successfully"
}

failure {
  echo "failed"
}

}

}
