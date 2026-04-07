#python -m http.server 8000

docker build -t scholar-reader .
docker run --rm -p 8080:80 scholar-reader
