FROM node:20.20.0


LABEL APP_NAME="MODERN TODO APP"


# Build-time arguments
ARG APP_AUTHOR="RAJ SONI"
ARG APP_VERSION="VERSION 1"
ARG RELEASE_DATE="14-02-2026"
ARG VITE_BACKEND_URL="http://13.203.20.237:5000"
ARG MODE="PRODUCTION"


# Runtime environment variables (default from ARG, can override with docker run -e)
ENV APP_AUTHOR=${APP_AUTHOR}
ENV APP_VERSION=${APP_VERSION}
ENV RELEASE_DATE=${RELEASE_DATE}
ENV VITE_BACKEND_URL=${VITE_BACKEND_URL}
ENV MODE=${MODE}
ENV PORT=5173


WORKDIR /frontend


COPY . /frontend


RUN ["npm", "install"]


VOLUME ["/frontend/data"]


EXPOSE 5173


CMD ["npm", "run",  "dev", "--", "--host", "0.0.0.0"]


